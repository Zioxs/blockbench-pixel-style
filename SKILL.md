---
name: blockbench-pixel-style
description: Build GeckoLib models and pixel textures in Blockbench through the blockbench MCP, in a chunky hand-shaded Minecraft style (low cube count, 1 px per unit, hue-shifted ramps). Use this for ANY request to make, model, reshape, rig (bones and pivots), texture, retexture or recolour a Minecraft asset - furniture, decoration, hat, cosmetic, armor, weapon, tool, item icon, mob or NPC - including casual Indonesian requests like "buatkan model kursi", "bikin texture pedang", "ganti warna", "benerin bentuknya" or "buat mob", even if the user does not name a style. Also handles the "model-audit" command (check and snap off-grid positions, sizes, rotations and pivots). Covers the model and its texture only; for motion (idle, walk, attack, open/close, keyframes, timing, .animation.json) use blockbench-animator instead; if one request asks for both a new model and its animation, start here and hand over to it once the texture is done.
---

# Blockbench pixel style: models and textures (GeckoLib)

Reply to the user in their language.

This skill ends at a finished, textured, well-rigged model. It creates no keyframes: motion belongs to the `blockbench-animator` skill, which has the measuring tools for it (see "Hand over to animation").

The style here was measured from a large, professionally made Java resource pack. Its character: **few cubes, bold silhouette, detail painted into the texture**. A good asset here reads clearly from five blocks away.

## Step 0: connect to Blockbench (every time, before anything else)

Nothing below works without a live connection, so do not plan geometry or write model files by hand until this passes.

1. If the `mcp__blockbench__*` tools are deferred, load them with ToolSearch (query `+blockbench`, large max_results).
2. Call `get_status`.
3. If it says it cannot reach Blockbench on 127.0.0.1:8787, start the app (`Start-Process "$env:LOCALAPPDATA\Programs\Blockbench\Blockbench.exe"`), wait a few seconds and retry. If it still fails, ask the user to run **Tools > Start MCP Server** in Blockbench, then retry.
4. If no `mcp__blockbench__*` tool exists at all, the server is not registered in this session. Tell the user to restart Claude; if it is still missing: `claude mcp add --scope user blockbench -- node "<home>\.claude\mcp\blockbench-mcp\dist\index.js"`. Stop here.

Never fall back to writing `.geo.json` by hand: the user wants to see and edit the model in Blockbench.

## Number grid (applies to every element you create or edit)

Positions (from/to), sizes, pivot points and rotations use whole numbers or **.25, .5, .75** only. Never write values like 4.137, 2.3 or 33.33: the user wants a model that is clean to read and edit in Blockbench, and fine decimals are usually rounding leftovers that also push box UVs off the pixel grid. The one exception is z-fighting: from/to and `inflate` may be nudged by **0.05** (at most 0.1, e.g. 4.05, 3.95, 8.1) to separate coplanar faces. Pivots and rotations never get a nudge. Rotations like 22.5 and 45 are fine. `fix_z_fighting` and some shape tools can emit finer offsets, so audit after them (below).

## Command: model-audit

When the user says "model-audit" (or asks to audit / check the numbers of the model), run the audit on the open project:

1. Pass the text of [scripts/model_audit.js](scripts/model_audit.js) as `code` to `execute_script` with `params` `{}`. It checks every cube (from, to, pivot, rotation, inflate), bone (pivot, rotation) and mesh (pivot, rotation, vertices) against the number grid.
2. Report to the user in a short table: element, field, axis, current value, suggested value. List `nudges` separately as "0.05 z-fighting offsets, please confirm they are intentional". If `clean` is true, say so and stop.
3. Ask before changing anything. On yes, run it again with `{"fix": true}` (one undo step: snaps to the nearest 0.25 and never collapses a cube to zero size).
4. Then `check_model`. Snapping can make faces coplanar; resolve those with 0.05 nudges (or let one part sink into the other), never with finer values, and audit again until clean. If the model was already textured and a size changed, run `pack_uv` / check the UVs and repaint the affected faces.
5. `screenshot_views` so the user sees the model still looks right.

Also run the audit (report only) yourself at Gate 1 and before export, and fix what it finds.

## Where this skill overrides the MCP server's own advice

The server (its tool descriptions, `get_guide`, `audit_complexity`) is tuned for dense, smooth, high-poly models. That is a different art style. Follow this table when they disagree:

| Server says | Do instead |
|---|---|
| 30-60 cubes for a prop, 100-180 for a mob | Use the budgets in [asset-types](references/asset-types.md); typically 5-40 |
| `audit_complexity` = `too_primitive` | Ignore the verdict. Do not use it as a gate |
| `detail_cubes` smooth bake | Hand-author pixel grids with `scripts/paint_matrix.js` |
| `paint_face` anime faces, VFX smooth gradients | Hand-place pixels with `paint_faces` |
| Layer 3-4 micro-voxels (studs, rivets, buckles) | Paint them as 1-2 px marks |

Its mechanical tools are still the right ones: `pack_uv`, `check_model`, `fix_z_fighting`, `check_sides`, `check_rig`, `screenshot_views`, `request_review`.

## Workflow

1. **Brief.** Name the asset type, in-game size and which parts will have to move (that decides the bones). Ask only for what you cannot sensibly default. If you search references with `find_references`, search the generic subject only (it goes to public search engines).
2. **Palette first.** Pick 3-5 materials with one base colour each (read [texturing](references/texturing.md)).
3. **Blockout.** `new_project` format `geckolib_model`, texture 64x64 (128x128 if large). Build bones and cubes following [modeling](references/modeling.md) and [asset-types](references/asset-types.md). Name every cube after its material (`seat_wood`, `cushion_cloth`), because the bake script picks colours by name. Build round parts (wheels, tyres, discs) as the flush 4-strip octagon in modeling.md, including its z-fighting order.
4. **Gate 1 - shape.** Run the model-audit script and fix off-grid numbers, then `check_model`, then `screenshot_views` (front_right, front, left, back), show the images in chat and ask there. Wait for approval. Silhouette changes are cheap now and expensive after painting.
5. **Texture.** `pack_uv` first, then `create_texture` at **exactly the `texture_size` that `pack_uv` returned** (it may grow the sheet, e.g. 64x64 to 64x128), then `apply_texture` and paint every visible face as a pixel grid (see "Painting" below), including cut-out shapes on planes. Look at the result with `get_texture {texture:"<name>"}` and `screenshot_views` and fix what reads as noise. Then clean the sheet (see "Clean the sheet" below).
6. **Gate 2 - texture.** Screenshots in chat again. Wait for approval.
7. **Save and export** into the folder the user names (ask if unknown): `.bbmodel`, `.geo.json`, texture `.png`.
8. **Hand over to animation** if the user asked for motion too.

Use `request_review` (Blockbench's MCP Copilot panel) instead of chat only if the user says they review there; `pending` means no answer yet, so poll with `wait_review`.

## Hand over to animation

When the request includes motion, finish the model first: every pivot move or renamed bone afterwards breaks keyframes. Before handing over, check that each moving part is its own bone with the pivot on the real joint, hinge or axle, and that legs hang from the bone that carries the hips rather than from the torso. Then invoke the `blockbench-animator` skill in the same project and give it the bone names, what each should do, and the user's wishes about the motion. If that skill is not available, say so rather than improvising keyframes here.

If the user asks for motion only, go straight to `blockbench-animator`.

When you change a model that **already has animations** (`list_animations`), keep bone names, parents and pivots as they are unless the user agrees; reshaping cubes and repainting is safe. If a pivot or bone must change, say which animations it affects and have them rechecked with `blockbench-animator`.

## Painting: author faces by hand

The source style is hand-painted, and a procedural bake does not pass for it: the user rejected a baked barrel as still lacking. **Every face the player sees gets a hand-authored pixel grid** via [scripts/paint_matrix.js](scripts/paint_matrix.js) (pass its text as `code` to `execute_script`):

```json
{"legend": {"a": "#521c2c", "b": "#6e2431", "c": "#8a2d35", "d": "#a33a38", "e": "#bb4d3b"},
 "faces": [{"cube": "body", "faces": ["north", "east", "south", "west"],
            "rows": ["cddcddddddcddc", "cdecdeeeedcedc"]}]}
```

One string per pixel row, as wide as the face (get face sizes from the cube dimensions). Read "How a face is composed" in [texturing](references/texturing.md) before writing the grids. Use the bake below only as an underlay for hidden or minor faces, or for a first colour check.

## Clean the sheet

The user wants a tidy texture sheet: only the UV islands keep colour, and everything else is transparent. `create_texture` fills the whole sheet with the base colour, and moved or deleted UVs leave old paint behind, so the exported PNG looks messy otherwise. After painting (and again after any UV change, before Gate 2 and before export), pass the text of [scripts/clear_unused.js](scripts/clear_unused.js) as `code` to `execute_script`, with `params` `{"texture": "<name>"}`. It keeps every pixel that any face's UV covers (hidden inner faces too, because they still reference those pixels) and clears the rest. Check the result with `get_texture`: you should see separate islands on a transparent background, and the model should look unchanged in `screenshot_views`.

## Underlay bake

Read [scripts/pixel_bake.js](scripts/pixel_bake.js) and pass its full text as `code` to `execute_script`, with `params`:

```json
{"materials": [
  {"match": "wood|leg|frame", "base": "#8a5632", "kind": "wood"},
  {"match": "cushion|cloth", "base": "#a8323e", "kind": "cloth"},
  {"match": ".*", "base": "#8d8580", "kind": "stone"}
], "seed": 7}
```

`match` is a regex tested against the cube name then its bone name; first hit wins, so put `.*` last. `kind`: `wood`, `stone`, `cloth`, `metal`, `foliage`, `flat`. Pass `"ramp": [5 hex colours, dark to light]` instead of `base` to control a ramp exactly. The script returns the ramps it used: reuse those hex values when hand-painting so the palette stays closed.

### Detail options (use them: a simple shape with a plain bake looks empty)

```json
{"match": "body|core", "base": "#a83038", "kind": "flat", "bulge": true,
 "bands": [{"from": 2, "to": 5, "base": "#5d6273", "rivets": 4}, {"from": 6, "to": 7.9},
           {"from": 14, "to": 15.9}, {"from": 17, "to": 20, "base": "#5d6273", "rivets": 4}],
 "frame": {"base": "#5d6273", "width": 1},
 "wear": {"base": "#8c9aa3", "amount": 0.012}}
```

That is a red iron drum on 2 cubes. `bands` are in world height, so they line up across cubes; with `base` they are straps (add `rivets` spacing), without it pressed ribs. `frame` rims lids and tabletops. `bulge` rounds a square body. `wear` chips the paint. Then hand-paint one focal feature on the front or top (warning emblem, label, bung, lock).

If `execute_script` is disabled in Blockbench settings, paint the same rules manually with `paint_faces`.

## Exporting

- Run the model-audit script first; export only a clean model.
- `save_project` for the `.bbmodel`, `export_project` for the geometry.
- Animations are exported by `blockbench-animator`, not here.
- Texture: run `clear_unused.js` first if any UV changed since the last clean, then `Blockbench.writeFile(path, {content: Texture.all[0].getDataURL(), savetype:'image'})`.
- `require` is not available inside `execute_script`.

In a mod project, check the GeckoLib version before choosing folders. GeckoLib 5: `assets/<modid>/geckolib/models/<type>/`. GeckoLib 4: `assets/<modid>/geo/`. Textures: `assets/<modid>/textures/<type>/`. `<type>` is `entity`, `block`, `item` or `armor`.
