// Body for Blockbench MCP execute_script. Hand-paint whole faces as letter grids.
// params: {legend:{a:"#hex",...}, faces:[{cube, face|faces:[...], rows:["aabb..",...]}], texture?}
// rows are upright as seen on the model, one char per pixel; "." leaves the pixel unchanged,
// "_" erases it (transparent, for plane cut-outs). Later entries paint over earlier ones.
const tex = params.texture
	? Texture.all.find(t => t.name === params.texture || t.uuid === params.texture)
	: Texture.getDefault() || Texture.all[0];
if (!tex) throw new Error('No texture: create_texture and apply_texture first');

// validate everything before touching the texture
const jobs = [];
for (const item of params.faces) {
	const cubes = Cube.all.filter(c => c.name === item.cube);
	if (!cubes.length) throw new Error(`No cube named ${item.cube}`);
	for (const cube of cubes) for (const key of item.faces || [item.face]) {
		const f = cube.faces[key];
		const [u1, v1, u2, v2] = f.uv;
		const pw = Math.round(Math.abs(u2 - u1)), ph = Math.round(Math.abs(v2 - v1));
		const rot = f.rotation || 0, turned = rot === 90 || rot === 270;
		const w = turned ? ph : pw, h = turned ? pw : ph;
		if (item.rows.length > h || item.rows.some(r => r.length !== w)) {
			throw new Error(`${item.cube}.${key} is ${w}x${h}; got ${item.rows.length} rows of ${[...new Set(item.rows.map(r => r.length))]}`);
		}
		for (const ch of item.rows.join('')) {
			if (ch !== '.' && ch !== '_' && !params.legend[ch]) throw new Error(`"${ch}" is not in the legend`);
		}
		jobs.push({ f, rows: item.rows, w, h, pw, ph, rot });
	}
}

tex.edit(canvas => {
	const ctx = canvas.getContext('2d');
	for (const { f, rows, w, h, pw, ph, rot } of jobs) {
		const [u1, v1, u2, v2] = f.uv;
		const x0 = Math.round(Math.min(u1, u2)), y0 = Math.round(Math.min(v1, v2));
		rows.forEach((row, y) => [...row].forEach((ch, x) => {
			if (ch === '.') return;
			let tx = x, ty = y;
			if (rot === 90) { tx = h - 1 - y; ty = x; }
			else if (rot === 180) { tx = w - 1 - x; ty = h - 1 - y; }
			else if (rot === 270) { tx = y; ty = w - 1 - x; }
			if (u1 > u2) tx = pw - 1 - tx;
			if (v1 > v2) ty = ph - 1 - ty;
			if (ch === '_') return ctx.clearRect(x0 + tx, y0 + ty, 1, 1);
			ctx.fillStyle = params.legend[ch];
			ctx.fillRect(x0 + tx, y0 + ty, 1, 1);
		}));
	}
}, { edit_name: 'paint matrix' });

return { painted_faces: jobs.length };
