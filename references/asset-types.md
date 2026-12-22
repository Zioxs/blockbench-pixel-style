# Asset types: budgets, sizes, bones

16 units = 1 block. Budgets are what the source pack actually uses; going well over usually means detail that should have been painted.

Contents: [Furniture and decoration](#furniture-and-decoration) · [Cosmetics and armor](#cosmetics-and-armor) · [Weapons, tools, items](#weapons-tools-items) · [Mobs and NPCs](#mobs-and-npcs)

## Furniture and decoration

- **Cubes:** single object (barrel, crate, pot) 1-5; furniture with legs or parts 5-12; set pieces with props 20-35. The low end is the right default.
- **Size:** typically about 18 wide x 24 tall x 14 deep; large pieces up to 48 (3 blocks). Base at y=0, centred on x/z.
- **Format use:** GeckoLib block entity. A `root` bone, plus separate bones only for moving parts (lid, door, fan, hanging sign).
- **Pivots of moving parts:** lid and door on the hinge edge, fan and wheel at the exact centre, hanging sign at its top.

## Cosmetics and armor

- **Cubes:** 8-20 typical, 40 for showpieces.
- **Bones:** GeckoLib armor default names: `armorHead`, `armorBody`, `armorRightArm`, `armorLeftArm`, `armorRightLeg`, `armorLeftLeg`, `armorRightBoot`, `armorLeftBoot`. Include the ones the slot uses; put your own parts in child bones.
- **Player reference (do not export these cubes):** head [-4,24,-4]..[4,32,4], pivot (0,24,0). Body [-4,12,-2]..[4,24,2]. Arms 4x12x4 either side of the body from y=12 to 24, pivots at x=±5, y=22. Legs 4x12x4 from y=0 to 12, pivots at x=±2, y=12. Right is +X; confirm with `which_side`.
- **Fit:** sit 0.25-0.5 outside the body surface so skin never pokes through. Hats may be 1.5-2x the head width: bold reads better.
- **Backpacks** go under `armorBody` on the +Z side. **Balloons and floating pets** hang above and behind on their own bone with a string made from a plane.
- **Dangling parts** (ears, ribbon, balloon) get their own bone, pivot at the attachment point, so they can sway.

## Weapons, tools, items

Two separate deliverables; ask which are needed if unclear.

- **Inventory icon:** 16x16 (32x32 for detailed gear) PNG, painted per the icon rules in texturing.md. No cubes needed.
- **Held 3D model:** GeckoLib item, 5-30 cubes, length 20-32. Blade or head can be 1 unit thick with the profile built from stepped cubes (`voxelize_matrix` with `merge_adjacent:true`) or a plane with painted cut-out for ornament. Put a `root` bone at the grip so it rotates around the hand.
- **Moving parts** (magazine, bolt, string, hinge) each get their own bone.

## Mobs and NPCs

- **Cubes:** small critter 10-25, standard NPC or mob 20-50, large creature up to about 100.
- **Parts:** the pack splits mobs into head, body, arms, legs, tail, wings, held prop, usually 1-8 cubes each (the body or base carries the most). Mirror that as bones.
- **Bones:** `root` > `body` > `head`, `arm_left/right`, `tail`, `wing_left/right`; `leg_left/right` directly under `root`. Pivot at the real joint. One bone per limb is enough for the chunky style; add a lower segment only if the planned motion needs an elbow or knee (this overrides the server's three-segment rule; `check_rig` may complain, which is acceptable).
- **Proportions:** big head, short limbs. Head is often as wide as the body or wider.
- **Face:** painted, 1-2 px eyes with a highlight, no separate cubes except snout, beak, brows or ears.
- **Ready to walk:** legs are children of `root` (the hips), not of `body`, so leaning the body does not drag the feet. Give both legs of a pair the same length and pivot height, soles at y=0.
