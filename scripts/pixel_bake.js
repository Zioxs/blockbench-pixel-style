// Body for Blockbench MCP execute_script. params: {materials:[{match,base|ramp,kind,...}], texture?, seed?}
// Paints every textured cube face with a 5-step hue-shifted ramp: light top, dark bottom,
// symmetric left/right, plus material marks in small pixel clusters.
// Optional per material (this is where the detail of a simple shape comes from):
//   bands:  [{from, to, base|ramp, rivets}]  painted straps/ribs at world heights on side faces.
//           Omit base/ramp for a pressed rib in the material's own colour. rivets = px spacing.
//   frame:  {base|ramp, width}   rim ring plus inset groove on up/down faces (lids, tabletops)
//   bulge:  true                 lighter centre, darker edges: fakes roundness on a square body
//   wear:   {base|ramp, amount}  chips and scratches (amount about 0.01)
const mats = params.materials;
if (!mats || !mats.length) throw new Error('params.materials is required');
const tex = params.texture
	? Texture.all.find(t => t.name === params.texture || t.uuid === params.texture)
	: Texture.getDefault() || Texture.all[0];
if (!tex) throw new Error('No texture: create_texture and apply_texture first');

const uvW = tex.uv_width || Project.texture_width, uvH = tex.uv_height || Project.texture_height;
if (tex.width !== uvW || tex.height !== uvH) {
	throw new Error(`Texture is ${tex.width}x${tex.height} but UV space is ${uvW}x${uvH}: create the texture at the size pack_uv reported`);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function ramp(hex) {
	const n = parseInt(hex.slice(1), 16);
	const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
	const v = Math.max(r, g, b), d = v - Math.min(r, g, b), s = v ? d / v : 0;
	let h = 0;
	if (d) h = 60 * (v === r ? ((g - b) / d) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4);
	h = (h + 360) % 360;
	// shortest way round to yellow (60 deg)
	const toYellow = ((60 - h + 540) % 360) - 180;
	return [-2, -1, 0, 1, 2].map(i => {
		const hh = (h + clamp(6 * i, -Math.abs(toYellow), Math.abs(toYellow)) * Math.sign(toYellow || 1) + 360) % 360;
		const ss = clamp(s - 0.02 * i, 0, 1) * (i === 2 ? 0.85 : 1);
		const vv = clamp(v + 0.09 * i, 0.12, 1);
		const f = k => {
			const t = (k + hh / 60) % 6;
			return Math.round(255 * (vv - vv * ss * clamp(Math.min(t, 4 - t), 0, 1)));
		};
		return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join('');
	});
}

let seed = (params.seed || 1) >>> 0;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

const rampOf = o => o && (o.ramp || (o.base && ramp(o.base)));
const compiled = mats.map(m => ({
	re: new RegExp(m.match, 'i'), kind: m.kind || 'flat', ramp: rampOf(m), match: m.match, bulge: m.bulge,
	bands: (m.bands || []).map(b => ({ from: b.from, to: b.to, rivets: b.rivets, ramp: rampOf(b) })),
	frame: m.frame && { width: m.frame.width || 2, ramp: rampOf(m.frame) },
	wear: m.wear && { amount: m.wear.amount || 0.01, ramp: rampOf(m.wear) },
}));
// whole-model height, so the bottom of the object is darker than its top, not only each face
const lowY = Math.min(...Cube.all.map(c => c.from[1])), highY = Math.max(...Cube.all.map(c => c.to[1]));

function shade(w, h, face, kind) {
	const g = Array.from({ length: h }, () => new Array(w).fill(2));
	const side = face !== 'up' && face !== 'down';
	const add = (x, y, d) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] += d; };
	if (face === 'down') g.forEach(r => r.fill(1));
	if (side && h >= 2) {
		const low = Math.max(1, Math.round(h * 0.25));
		for (let x = 0; x < w; x++) {
			add(x, 0, 1);
			for (let y = h - low; y < h; y++) add(x, y, -1);
		}
	}
	const clusters = (density, deltas, cw, ch) => {
		for (let i = 0; i < Math.round(w * h * density); i++) {
			const x = Math.floor(rand() * w), y = Math.floor(rand() * h), d = deltas[Math.floor(rand() * deltas.length)];
			const lw = 1 + Math.floor(rand() * cw), lh = 1 + Math.floor(rand() * ch);
			for (let a = 0; a < lw; a++) for (let b = 0; b < lh; b++) add(x + a, y + b, d);
		}
	};
	if (w >= 3 && h >= 3) {
		if (kind === 'wood') {
			for (let y = 3; y < h - 1; y += 4) for (let x = 0; x < w; x++) add(x, y, -1);
			clusters(0.04, [-1, 1], 3, 1);
		} else if (kind === 'stone') {
			clusters(0.06, [-1, -1, 1], 2, 2);
		} else if (kind === 'cloth') {
			for (let x = 1; x < w - 1; x++) for (let y = 1; y < h; y++) add(x, y, x % 4 === 1 ? 1 : x % 4 === 3 ? -1 : 0);
		} else if (kind === 'metal') {
			const band = Math.max(1, Math.floor(h * 0.3));
			for (let x = 1; x < w - 1; x++) { add(x, band, x < w / 2 ? 2 : 1); add(x, h - 2, -1); }
		} else if (kind === 'foliage') {
			clusters(0.1, [-1, 1], 1, 3);
		}
	}
	// soft corners and a quiet side frame on larger faces
	if (w >= 4 && h >= 4) [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].forEach(([x, y]) => add(x, y, -1));
	if (w >= 8 && h >= 6) for (let y = 1; y < h - 1; y++) { add(0, y, -1); add(w - 1, y, -1); }
	return g;
}

// features laid over the base shading; returns a grid of [ramp, level]
function detail(g, w, h, key, m, cube) {
	const out = g.map(r => r.map(l => [m.ramp, l]));
	const side = key !== 'up' && key !== 'down';
	const put = (x, y, r, l) => { if (x >= 0 && y >= 0 && x < w && y < h) out[y][x] = [r, l]; };
	if (side) {
		const tall = cube.to[1] - cube.from[1], span = highY - lowY || 1;
		const worldY = y => cube.to[1] - (y + 0.5) * tall / h;
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const at = (worldY(y) - lowY) / span;
			if (at < 0.22) out[y][x][1] -= 1;
			if (m.bulge && w >= 8) {
				const edge = Math.min(x, w - 1 - x);
				if (edge < 2) out[y][x][1] -= 1;
				else if (edge >= Math.floor(w * 0.33) && at > 0.22) out[y][x][1] += 1;
			}
		}
		m.bands.forEach(b => {
			const rows = [];
			for (let y = 0; y < h; y++) if (worldY(y) > b.from && worldY(y) < b.to) rows.push(y);
			rows.forEach((y, i) => {
				for (let x = 0; x < w; x++) {
					const l = i === 0 ? 3 : i === rows.length - 1 && rows.length > 1 ? 1 : 2;
					const edge = x === 0 || x === w - 1 ? 1 : 0;
					put(x, y, b.ramp || m.ramp, l - edge);
				}
			});
			if (!rows.length) return;
			// cast shadow under the band
			const below = rows[rows.length - 1] + 1;
			if (below < h) for (let x = 0; x < w; x++) out[below][x][1] -= 1;
			if (b.rivets) {
				const y = rows[Math.floor((rows.length - 1) / 2)];
				for (let x = Math.floor(b.rivets / 2); x < w - 1; x += b.rivets) {
					put(x, y, b.ramp || m.ramp, 4);
					put(x, y + 1, b.ramp || m.ramp, 0);
				}
			}
		});
	} else if (m.frame && w >= 6 && h >= 6) {
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const d = Math.min(x, y, w - 1 - x, h - 1 - y);
			if (d < m.frame.width) put(x, y, m.frame.ramp || m.ramp, d === 0 ? 2 : 3);
			else if (d === m.frame.width) put(x, y, m.ramp, 0);
			else put(x, y, m.ramp, d === m.frame.width + 1 ? 3 : 2);
		}
	}
	if (m.wear && w >= 4 && h >= 4) {
		for (let i = 0; i < Math.round(w * h * m.wear.amount); i++) {
			const x = 1 + Math.floor(rand() * (w - 2)), y = 1 + Math.floor(rand() * (h - 3));
			const r = m.wear.ramp || m.ramp;
			put(x, y, r, 3);
			if (rand() < 0.6) put(x + 1, y, r, 2);
			put(x, y + 1, m.ramp, 0);
		}
	}
	return out;
}

const used = {}, unmatched = [];
let faces = 0;
tex.edit(canvas => {
	const ctx = canvas.getContext('2d');
	Cube.all.forEach(cube => {
		const bone = cube.parent && cube.parent.name ? cube.parent.name : '';
		const m = compiled.find(c => c.re.test(cube.name)) || compiled.find(c => c.re.test(bone));
		if (!m) { unmatched.push(cube.name); return; }
		used[m.match] = m.ramp;
		for (const key in cube.faces) {
			const f = cube.faces[key];
			if (f.texture === null) continue;
			const [u1, v1, u2, v2] = f.uv;
			const x0 = Math.floor(Math.min(u1, u2) + 1e-4), x1 = Math.ceil(Math.max(u1, u2) - 1e-4);
			const y0 = Math.floor(Math.min(v1, v2) + 1e-4), y1 = Math.ceil(Math.max(v1, v2) - 1e-4);
			const pw = x1 - x0, ph = y1 - y0;
			if (pw < 1 || ph < 1) continue;
			const rot = f.rotation || 0, turned = rot === 90 || rot === 270;
			const w = turned ? ph : pw, h = turned ? pw : ph; // upright size on the model
			const g = detail(shade(w, h, key, m.kind), w, h, key, m, cube);
			for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
				// upright (x,y) -> position inside the UV rectangle
				let tx = x, ty = y;
				if (rot === 90) { tx = h - 1 - y; ty = x; }
				else if (rot === 180) { tx = w - 1 - x; ty = h - 1 - y; }
				else if (rot === 270) { tx = y; ty = w - 1 - x; }
				if (u1 > u2) tx = pw - 1 - tx;
				if (v1 > v2) ty = ph - 1 - ty;
				const [r, level] = g[y][x];
				ctx.fillStyle = r[clamp(level, 0, 4)];
				ctx.fillRect(x0 + tx, y0 + ty, 1, 1);
			}
			faces++;
		}
	});
}, { edit_name: 'pixel bake' });

return { painted_faces: faces, ramps: used, unmatched_cubes: unmatched };
