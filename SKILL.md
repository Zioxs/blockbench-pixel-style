---
name: blockbench-pixel-style
description: Create GeckoLib models, pixel textures and animations in Blockbench through the blockbench MCP, in a chunky hand-shaded Minecraft style (low cube count, 1 px per unit, hue-shifted ramps). Use this for ANY request to make, model, texture, retexture, recolour or animate a Minecraft asset - furniture, decoration, hat, cosmetic, armor, weapon, tool, item icon, mob or NPC - or whenever Blockbench, .bbmodel, GeckoLib or geo.json comes up, including casual Indonesian requests like "buatkan model kursi", "bikin texture pedang" or "buat mob". Use it even if the user does not name a style.
---

# Blockbench pixel style (GeckoLib)

Reply to the user in their language.

The style here was measured from a large, professionally made Java resource pack. Its character: **few cubes, bold silhouette, detail painted into the texture**. A good asset here reads clearly from five blocks away.

## Step 0: connect to Blockbench (every time, before anything else)

Nothing below works without a live connection, so do not plan geometry or write model files by hand until this passes.

1. If the `mcp__blockbench__*` tools are deferred, load them with ToolSearch (query `+blockbench`, large max_results).
2. Call `get_status`.
3. If it says it cannot reach Blockbench on 127.0.0.1:8787, start the app (`Start-Process "$env:LOCALAPPDATA\Programs\Blockbench\Blockbench.exe"`), wait a few seconds and retry. If it still fails, ask the user to run **Tools > Start MCP Server** in Blockbench, then retry.
4. If no `mcp__blockbench__*` tool exists at all, the server is not registered in this session. Tell the user to restart Claude; if it is still missing: `claude mcp add --scope user blockbench -- node "<home>\.claude\mcp\blockbench-mcp\dist\index.js"`. Stop here.

Never fall back to writing `.geo.json` by hand: the user wants to see and edit the model in Blockbench.

## Where this skill overrides the MCP server's own advice

The server (its tool descriptions, `get_guide`, `audit_complexity`) is tuned for dense, smooth, high-poly models. That is a different art style. Follow this table when they disagree:

| Server says | Do instead |
|---|---|
| 30-60 cubes for a prop, 100-180 for a mob | Use the budgets in [asset-types](references/asset-types.md); typically 5-40 |
| `audit_complexity` = `too_primitive` | Ignore the verdict. Do not use it as a gate |
| `detail_cubes` smooth bake | Hand-author pixel grids with `scripts/paint_matrix.js` |
| `paint_face` anime faces, VFX smooth gradients | Hand-place pixels with `paint_faces` |
| Layer 3-4 micro-voxels (studs, rivets, buckles) | Paint them as 1-2 px marks |

Its mechanical tools are still the right ones: `pack_uv`, `check_model`, `fix_z_fighting`, `check_sides`, `check_rig`, `analyze_animation`, `screenshot_views`, `request_review`.

## Workflow

1. **Brief.** Name the asset type, in-game size and what moves. Ask only for what you cannot sensibly default. If you search references with `find_references`, search the generic subject only (it goes to public search engines).
2. **Palette first.** Pick 3-5 materials with one base colour each (read [texturing](references/texturing.md)).
3. **Blockout.** `new_project` format `geckolib_model`, texture 64x64 (128x128 if large). Build bones and cubes following [modeling](references/modeling.md) and [asset-types](references/asset-types.md). Name every cube after its material (`seat_wood`, `cushion_cloth`), because the bake script picks colours by name. Build round parts (wheels, tyres, discs) as the flush 4-strip octagon in modeling.md, including its z-fighting order.
4. **Gate 1 - shape.** Run `check_model`, then `screenshot_views` (front_right, front, left, back), show the images in chat and ask there. Wait for approval. Silhouette changes are cheap now and expensive after painting.
5. **Texture.** `pack_uv` first, then `create_texture` at **exactly the `texture_size` that `pack_uv` returned** (it may grow the sheet, e.g. 64x64 to 64x128), then `apply_texture` and paint every visible face as a pixel grid (see "Painting" below), including cut-out shapes on planes. Look at the result with `get_texture {texture:"<name>"}` and `screenshot_views` and fix what reads as noise. Then clean the sheet (see "Clean the sheet" below).
6. **Gate 2 - texture.** Screenshots in chat again. Wait for approval.
7. **Animate** (see asset-types), verify with `analyze_animation`.
8. **Save and export** into the folder the user names (ask if unknown): `.bbmodel`, `.geo.json`, `.animation.json`, texture `.png`.

Use `request_review` (Blockbench's MCP Copilot panel) instead of chat only if the user says they review there; `pending` means no answer yet, so poll with `wait_review`.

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

- `save_project` for the `.bbmodel`, `export_project` for the geometry.
- Animations: `execute_script` with `Animator.buildFile(undefined, false)`, stringify, write with `Blockbench.writeFile(path, {content, savetype:'text'})`.
- Texture: run `clear_unused.js` first if any UV changed since the last clean, then `Blockbench.writeFile(path, {content: Texture.all[0].getDataURL(), savetype:'image'})`.
- `require` is not available inside `execute_script`.

In a mod project, check the GeckoLib version before choosing folders. GeckoLib 5: `assets/<modid>/geckolib/models/<type>/`, `assets/<modid>/geckolib/animations/<type>/`. GeckoLib 4: `assets/<modid>/geo/`, `assets/<modid>/animations/`. Textures: `assets/<modid>/textures/<type>/`. `<type>` is `entity`, `block`, `item` or `armor`.
