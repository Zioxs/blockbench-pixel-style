# Modeling: how the shapes are built

## Principles

- **Simplest shape that reads; detail goes in the texture.** This is the user's explicit preference. A cube earns its place only if removing it changes the silhouette. Rings, hoops, ribs, bands, rivets, caps, bungs, handles flush with a surface, panels and trim are **painted**. A barrel or drum is 2 cubes: a body, plus a core inset 1 unit per side that sticks out 2 units above and below. Keep it square in cross-section (`bulge` in the bake fakes the roundness). When in doubt, start with fewer cubes than you think.
- **Silhouette first.** Exaggerate what identifies the object (big mushroom cap, wide hat brim, oversized head) and drop what does not.
- **Cubes for volume, planes for lace, texture for everything else.** If a detail would be under 1 unit proud, paint it.
- **1 px = 1 unit.** Keep one texel density across the whole model. Mixed densities are the quickest way to look wrong.
- **Whole-unit sizes**, with 0.5 or 0.25 used for offsets and thin trim. Posts and legs are 2x2; 1x1 is for stems and wires.
- **Number grid.** Positions, sizes, pivots and rotations end in .0, .25, .5 or .75, nothing finer. The only exception is a 0.05 (max 0.1) nudge on from/to or inflate to stop z-fighting. See "Number grid" and the model-audit command in SKILL.md.

## Techniques (in order of how often they matter)

1. **Zero-thickness planes with painted cut-outs.** Over a third of all elements in the pack. Use them for leaves, petals, wings, feathers, hat brims, ribbons, strings, chains, flames, curls, halos, fringe, cobwebs. One dimension is 0, two faces mapped, and transparent pixels draw the shape.
2. **Crossed or angled planes.** Two planes at 45 degrees for plants and flames; one tilted plane for a droop or flare.
3. **Overlay shell.** A second cube slightly larger than the first (`inflate` 0.25 is the usual value; 0.05, 0.1, 0.25 or 0.5) for hat bands, trims, aprons, collars, clothing layers, hair over a head.
4. **Rotation for movement.** Tilt parts to break the box grid: leaning bread in a basket, splayed leaves, ears, tail, brim. Free angles are allowed in GeckoLib; the pack's own habit is mostly 22.5 and 45 degrees, so start there and deviate with a reason.
5. **Stacked and stepped blocks** to taper or round (statue head, bell, pot) instead of many slivers.
6. **Round parts (wheels, tyres, discs, logs seen end-on) are a flush octagon of 4 strips.** The user rejected a stepped cross with a square core as too boxy, and rejected 45-degree cubes whose ends poke through the other cubes. Build it like this (see "Flush octagon" below).
7. **Open containers** are thin walls (1 unit) around a cavity with a darker inside, with contents poking above the rim.
8. **Set dressing** on furniture: a few small props (candle, bottle, book, cloth draped over an edge) at slightly different angles turn a table into a potion station.

## Flush octagon (round parts)

For a round part of diameter `D` and thickness `T`, around one axis:

- **4 strips, all `D` long and `W = D x tan(22.5°) ≈ 0.414 x D` wide** (that is the octagon's edge length): `a` lies along the first in-plane axis, `b` along the second, and `c` and `d` are copies of `a` and `b` rotated 45 degrees about the part's axis. Use a whole `W`: D 8 → W 3, D 12 → W 5, D 16 → W 7.
- Every strip's end then *is* one flat of the octagon. Nothing pokes out and every outer face lies flush. The usual mistake is to make the 45-degree strips longer or wider "to fill the corners". That makes them stick through the neighbouring flats.
- Put all 4 cubes on the same origin (the part's centre), and give each wheel its own bone at that centre so it can spin or be posed.
- A tyre lying flat rotates its strips about Y. A wheel standing up rotates them about its axle (X or Z). Lean or stack whole wheels by rotating their bone, never by tilting single strips.
- 4 strips per wheel is the budget. A stack of 4 tyres plus one leaning tyre is 20 cubes, and that is fine.

## Avoid z-fighting

Never leave two faces on the same plane. Offset by 0.05 (or 0.1, or a whole 0.25 step) or let one part sink into the other. Run `check_model`, then `fix_z_fighting` if needed, and run the model-audit afterwards because that tool may write finer offsets.

**Overlapping strips (octagons, crosses) that share the same front and back plane:** do not fix these with `inflate` or `fix_z_fighting`. Inflate also grows the strip ends, which breaks the flush outline. Instead, slide each strip along the part's axis without changing its size, so the box UV stays on whole pixels. Use steps of exactly 0.05: `check_model` still counts 0.01 as coplanar, and anything finer breaks the number grid:

| strip | shift along the axis |
|---|---|
| `a` (axis-aligned) | +0.1 |
| `b` (axis-aligned) | +0.05 |
| `c` (45 degrees) | -0.05 |
| `d` (45 degrees) | -0.1 |

**Order matters for the texture:** keep the axis-aligned strips on top and the diagonals below. If they alternate (a, c, b, d), the visible face is pieced together from strips at four different angles, and the painted rings read as a spiral. The order flips on the opposite face, so point the + side at the face players see (the top of a lying tyre, the outer side of a leaning wheel).

## UV

- Run `pack_uv` after the last geometry change and before painting; re-run if cubes change.
- Mirrored parts may share the same UV area. So may identical repeated parts (every tyre in a stack, every plank in a fence): pack the first copy only, then copy its `uv_offset` to the rest. That keeps the sheet small (a 4-tyre stack fits 64x128 instead of 64x512), and they are painted once.
- Planes and sub-unit cubes need per-face UV; `pack_uv` handles that.

## Orientation

The model faces -Z (north), so its own right side is +X. A front screenshot is mirrored. Use `side:` when adding paired parts and `check_sides` afterwards.
