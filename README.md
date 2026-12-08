# blockbench-pixel-style

A Claude skill for making GeckoLib models, pixel textures and animations in Blockbench through the Blockbench MCP server, in a chunky, hand-shaded Minecraft style: few cubes, bold silhouette, detail painted into a 1 px-per-unit texture with hue-shifted ramps.

## Contents

| Path | What it is |
|---|---|
| `SKILL.md` | The workflow: connect to Blockbench, palette, blockout, shape gate, texture, texture gate, animate, export |
| `references/modeling.md` | Shape rules, the flush 4-strip octagon for round parts, z-fighting order |
| `references/texturing.md` | Palette ramps, lighting, how a face is composed, material recipes, 2D icons |
| `references/asset-types.md` | Cube budgets, sizes, bones and animation per asset type |
| `scripts/paint_matrix.js` | Hand-paint faces as letter grids (`execute_script`) |
| `scripts/pixel_bake.js` | Procedural underlay bake for hidden or minor faces |
| `scripts/clear_unused.js` | Make every texture pixel no UV uses transparent, so the sheet stays tidy |
| `evals/` | Test prompts |

## Install

Copy this folder to `~/.claude/skills/blockbench-pixel-style/`. It needs a Blockbench MCP server running (Blockbench: **Tools > Start MCP Server**) and the GeckoLib plugin.
