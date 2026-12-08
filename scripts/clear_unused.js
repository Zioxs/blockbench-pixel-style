// Body for Blockbench MCP execute_script. Make every texture pixel that no face's UV
// covers fully transparent, so the sheet holds only painted islands (no fill colour,
// no leftovers from an earlier UV layout).
// params: {texture?: "name|uuid"}  (default: the project's default texture)
// Run it as the last texture step: after pack_uv and painting, and again after any
// change to UVs. Faces whose texture is another sheet (or none) do not count.
const tex = params.texture
	? Texture.all.find(t => t.name === params.texture || t.uuid === params.texture)
	: Texture.getDefault() || Texture.all[0];
if (!tex) throw new Error('No texture found');

const W = tex.width, H = tex.height;
// UV space can differ from pixel size (uv_width/uv_height); scale rects to pixels.
const sx = W / (tex.uv_width || Project.texture_width);
const sy = H / (tex.uv_height || Project.texture_height);
const keep = new Uint8Array(W * H);
let faces = 0;

// f.texture: a uuid, false (no texture), or null/undefined (falls back to the default).
const isDefault = tex === (Texture.getDefault() || Texture.all[0]);
const usesTex = f => f.texture === tex.uuid || (f.texture == null && isDefault);

for (const cube of Cube.all) {
	for (const f of Object.values(cube.faces)) {
		if (!usesTex(f)) continue;
		const [u1, v1, u2, v2] = f.uv;
		const x0 = Math.max(0, Math.floor(Math.min(u1, u2) * sx));
		const x1 = Math.min(W, Math.ceil(Math.max(u1, u2) * sx));
		const y0 = Math.max(0, Math.floor(Math.min(v1, v2) * sy));
		const y1 = Math.min(H, Math.ceil(Math.max(v1, v2) * sy));
		if (x1 <= x0 || y1 <= y0) continue;
		for (let y = y0; y < y1; y++) keep.fill(1, y * W + x0, y * W + x1);
		faces++;
	}
}
if (!faces) throw new Error('No face uses this texture: apply_texture first');

let cleared = 0;
tex.edit(canvas => {
	const ctx = canvas.getContext('2d');
	const img = ctx.getImageData(0, 0, W, H);
	for (let i = 0; i < W * H; i++) {
		if (!keep[i] && img.data[i * 4 + 3] !== 0) { img.data[i * 4 + 3] = 0; cleared++; }
	}
	ctx.putImageData(img, 0, 0);
}, { edit_name: 'clear unused pixels' });

return { texture: tex.name, faces_kept: faces, pixels_cleared: cleared, kept_pixels: keep.reduce((a, b) => a + b, 0) };
