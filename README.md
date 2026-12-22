# blockbench-pixel-style

A Claude skill for making GeckoLib models and pixel textures in Blockbench through the Blockbench MCP server, in a chunky, hand-shaded Minecraft style: few cubes, bold silhouette, detail painted into a 1 px-per-unit texture with hue-shifted ramps. Animation is handled by the separate `blockbench-animator` skill.

## Contents

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow: connect to Blockbench, palette, blockout, shape gate, texture, texture gate, export, hand over to animation |
| `references/modeling.md` | Shape rules, the flush 4-strip octagon for round parts, z-fighting order |
| `references/texturing.md` | Palette ramps, lighting, how a face is composed, material recipes, 2D icons |
| `references/asset-types.md` | Cube budgets, sizes and bones per asset type |
| `scripts/paint_matrix.js` | Hand-paint faces as letter grids (`execute_script`) |
| `scripts/pixel_bake.js` | Procedural underlay bake for hidden or minor faces |
| `scripts/model_audit.js` | The `model-audit` command: report and snap positions, sizes, pivots and rotations to the .25 grid (0.05 z-fighting nudges allowed) |
| `scripts/clear_unused.js` | Make every texture pixel no UV uses transparent, so the sheet stays tidy |
| `evals/` | Test prompts |

## Install

Copy this folder to `~/.claude/skills/blockbench-pixel-style/`. It needs a Blockbench MCP server running (Blockbench: **Tools > Start MCP Server**) and the GeckoLib plugin.
