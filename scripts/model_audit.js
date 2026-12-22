// Body for Blockbench MCP execute_script. The "model-audit" command: find every number
// in the model that is finer than the allowed grid, and optionally snap it.
// params: {fix?: boolean}  (default false: report only)
//
// Allowed values (the user's rule):
// - position (from/to), size, pivot (origin) and rotation: whole numbers or .25 / .5 / .75
// - z-fighting nudge: a multiple of 0.05 that sits at most 0.1 from the quarter grid
//   (e.g. 4.05, 3.95, 8.1, 0.05) is accepted on from/to and inflate only, and listed
//   under "nudges" so it can be checked as intentional. Pivots and rotations never nudge.
// Anything else (4.137, 2.3, 33.33, 0.01) is an issue. With fix:true it is rounded to the
// nearest 0.25; a cube that would collapse to zero size keeps 0.25 instead.
const EPS = 1e-4;
const onStep = (v, step) => Math.abs(v / step - Math.round(v / step)) < EPS;
const q = v => Math.round(v * 4) / 4;
const r4 = v => Math.round(v * 10000) / 10000;
const isGrid = v => onStep(v, 0.25);
const isNudge = v => onStep(v, 0.05) && Math.abs(v - q(v)) <= 0.1 + EPS;

const AX = ['x', 'y', 'z'];
const issues = [], nudges = [];
let fixed = 0;

function audit(el, kind, field, arr, allowNudge) {
	const out = arr.slice();
	arr.forEach((v, i) => {
		if (isGrid(v)) return;
		const where = { element: el.name, kind, field, axis: AX[i], value: r4(v) };
		if (allowNudge && isNudge(v)) { nudges.push(where); return; }
		out[i] = q(v);
		issues.push(Object.assign(where, { suggested: out[i] }));
	});
	return out;
}

const cubes = Cube.all, groups = Group.all;
const meshes = typeof Mesh !== 'undefined' ? Mesh.all : [];
if (params.fix) Undo.initEdit({ elements: cubes.concat(meshes), outliner: true });

for (const c of cubes) {
	const from = audit(c, 'cube', 'from', c.from, true);
	const to = audit(c, 'cube', 'to', c.to, true);
	const origin = audit(c, 'cube', 'pivot', c.origin, false);
	const rotation = audit(c, 'cube', 'rotation', c.rotation, false);
	if (c.inflate && !isGrid(c.inflate) && !isNudge(c.inflate))
		issues.push({ element: c.name, kind: 'cube', field: 'inflate', value: r4(c.inflate), suggested: q(c.inflate) || 0.25 });
	if (params.fix) {
		for (let i = 0; i < 3; i++) {
			// never collapse a real cube into a plane by rounding
			if (c.to[i] !== c.from[i] && from[i] === to[i]) to[i] = from[i] + (c.to[i] > c.from[i] ? 0.25 : -0.25);
		}
		const changed = (a, b) => a.some((v, i) => v !== b[i]);
		if (changed(from, c.from) || changed(to, c.to) || changed(origin, c.origin) || changed(rotation, c.rotation)) fixed++;
		c.from = from; c.to = to; c.origin = origin; c.rotation = rotation;
		if (c.inflate && !isGrid(c.inflate) && !isNudge(c.inflate)) { c.inflate = q(c.inflate) || 0.25; fixed++; }
	}
}

for (const g of groups) {
	const origin = audit(g, 'bone', 'pivot', g.origin, false);
	const rotation = audit(g, 'bone', 'rotation', g.rotation, false);
	if (params.fix && (origin.some((v, i) => v !== g.origin[i]) || rotation.some((v, i) => v !== g.rotation[i]))) {
		g.origin = origin; g.rotation = rotation; fixed++;
	}
}

let meshVertexIssues = 0;
for (const m of meshes) {
	const origin = audit(m, 'mesh', 'pivot', m.origin, false);
	const rotation = audit(m, 'mesh', 'rotation', m.rotation, false);
	for (const p of Object.values(m.vertices)) {
		const off = p.filter(v => !isGrid(v) && !isNudge(v)).length;
		if (off) { meshVertexIssues += off; if (params.fix) { for (let i = 0; i < 3; i++) if (!isGrid(p[i]) && !isNudge(p[i])) p[i] = q(p[i]); } }
	}
	if (params.fix && (origin.some((v, i) => v !== m.origin[i]) || rotation.some((v, i) => v !== m.rotation[i]))) {
		m.origin = origin; m.rotation = rotation; fixed++;
	}
}

if (params.fix) {
	Canvas.updateAll();
	Undo.finishEdit('model-audit: snap to 0.25 grid');
}

return {
	checked: { cubes: cubes.length, bones: groups.length, meshes: meshes.length },
	clean: issues.length === 0 && meshVertexIssues === 0,
	issue_count: issues.length,
	issues: issues.slice(0, 150),
	nudges: nudges.slice(0, 150),
	mesh_vertex_issues: meshVertexIssues,
	fixed: params.fix ? fixed : 0,
	next: params.fix
		? 'Run check_model: snapping can create new coplanar faces. Resolve them with 0.05 nudges, not finer values.'
		: (issues.length ? 'Show the issues to the user, then run again with {"fix": true} if they agree.' : 'Nothing to fix.'),
};
