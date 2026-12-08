# Texturing: palette, lighting, shading

Numbers come from measuring about 5,800 textures and 7,400 models of the source pack.

## Palette

- **One ramp per material, 4-5 steps.** Whole texture: about 8-17 colours (16 px icon: 8-15, 64 px sheet: 11-17). A closed palette is what makes it look designed.
- **Value step** between neighbouring shades: about 9% brightness. Closer is mud, further is posterised. Metal is the exception and may jump further.
- **Hue shift:** each lighter step turns the hue about 6 degrees **toward yellow** by the shortest way round; each darker step turns away, toward red-violet or blue. So red goes to orange when lit, green to yellow-green, blue to cyan, purple to pink.
- **Saturation** barely changes (a point or two lower as it gets lighter). The very lightest accent is nearly white.
- **Darkest colour** is a deep tinted tone (around 33% value, 45% saturation): maroon-brown or navy-violet. Avoid pure black, which flattens everything around it. White is fine as a tiny specular.
- **Temperament:** earthy, slightly muted bases for wood, stone and leather (`#8a5632`, `#8d8580`, `#6b4a3a`); save saturated colour for the one or two focal accents (gem, flame, ribbon, flower).

Starting bases: dark wood `#6e3b26`, oak `#9a6a3e`, stone `#8d8580`, iron `#8c9aa3`, gold `#f0a818`, white cloth `#d9d8dc` (cool lavender-grey shadows), leaf `#2f7d3c`, red `#b23038`, plum leather `#4d3846`.

**Dyeable assets** (cosmetics meant to be tinted in game): paint them white to light lavender-grey only, and keep non-dyed parts on separate cubes.

## Lighting

The game already darkens side and bottom faces, so baked light is gentle and has one job: show form.

- **Side faces: lighter at the top, darker at the bottom**, about one ramp step apart. This is the single strongest habit in the pack.
- **No left/right light direction.** Side faces are symmetric, so the model looks right from every angle and mirrored UVs work.
- **Up faces** only slightly lighter than sides, **down faces** slightly darker.
- **Contact shadow:** darken 1-2 px where a part sits under an overhang or meets another part (under a tabletop, below a hat brim, around the neck).
- **2D icons:** light from the top, slightly left. Dark edge toward bottom-right.
- **Glow** (lamp, rune, eyes): paint flat and bright with no shadow, and use `set_texture_render_mode` emissive or an emissive layer if the mod supports it.

## How a face is composed

Learned by reading the source barrels pixel by pixel. Compose in this order:

1. **Zones.** Split the face into clear horizontal tiers (top fitting / upper body / lower body / bottom fitting). Upper tier uses lighter steps, lower tier darker. Each tier is mostly one flat tone.
2. **Structure lines.** 1 px seams one step darker, at **symmetric, regular columns** (every 4-6 px), running unbroken through the tier. They give planks, staves or panels.
3. **Highlight patches.** Inside each segment between seams, one rounded patch one step lighter (2-4 px tall, corners cut), in the upper half. This is what makes the surface feel painted and volumetric.
4. **Straps and hoops**, 4 rows: light top row, mid row, rivet row, dark shadow row. The outer 2-3 px at both ends of each row drop one step, which rounds the object.
5. **Rivets** are only **one step** lighter than their strap, every 3 px. Near-white dots look like glitter.
6. **Edge columns** of the body one step darker.
7. **At most one focal feature** (emblem, lock, label): 6x7 or so, two tones plus one inner colour, no outline noise.
8. **Lids:** outer rim, a 1 px dark groove, a lighter inner frame, flat centre, one small fitting off-centre.

**Round faces built from rotated strips** (the flush octagon in modeling.md): paint the face by each pixel's distance from the centre, as concentric rings (hole, bead, sidewall, rim lip, hub). A ring pattern looks the same however the strip is turned, so the 45-degree strips line up with the straight ones. Anything that depends on angle (spokes, lettering, a highlight on one side) breaks at the strip seams, so leave it out. Tread or edge faces get a small repeating grid as wide as one octagon flat, with a 1 px dark seam at one end, so the blocks repeat evenly around the part. Do not use a checkerboard: at this size it reads as noise.

No random speckle, chips or scratches on metal or wood unless the user asks for a damaged look. The pattern should be mirror-symmetric. Muted ramps (red example: `#521c2c #6e2431 #8a2d35 #a33a38 #bb4d3b`; iron: `#322d3a #46404f #5d5766 #787281 #968f98`).

## Shading style

- **Pixel clusters, not noise.** Marks are 2-4 px shapes that describe the material. Isolated single pixels scattered evenly look like static.
- **Rim and frame:** a 1 px lighter top edge and darker bottom edge on blocks of 4 px or more. Large flat panels (lids, tabletops, crates) get an inset frame or concentric square.
- **Soft corners:** the corner pixel one step darker rounds a cube without geometry.
- **No smooth gradients, no heavy dithering, no black outlines on 3D faces.**
- Small faces (under 3 px) can be one flat tone.

| Material | Recipe |
|---|---|
| Wood | Horizontal planks 3-4 px tall, 1 px darker seam, short 2-3 px grain dashes, a rare dark knot |
| Stone | Mid tone with irregular 2x2 speckle clusters lighter and darker, worn lighter top rim |
| Cloth | Vertical or radiating folds: soft light and shade stripes 1-2 px wide; hems one step darker |
| Metal / gold | High contrast, curved or horizontal highlight bands, near-white glint, deep warm lower edge |
| Foliage | Streaks following growth direction, darker at the base, leaf clumps as small clusters |
| Fur / hair | Short downward tufts, jagged boundary between two tones |
| Stone carving | Draw ornament (spirals, curls) as 1 px light lines with a shade beside them |

## 2D item icons (16x16, 32x32 for detailed gear)

- Tools and weapons run diagonally, handle bottom-left, head top-right.
- **Coloured outline:** the darkest step of that material, not black. Lighter outline on the lit side, darkest bottom-right.
- 3-4 shades per material; a 1-3 px highlight cluster near the top-left of the main mass.
- Give handle and head clearly different hues so the shape reads at slot size.
- Draw with `paint_texture` `pixel` ops on a transparent texture, then check it with `get_texture`.

## Check before gate 2

1. Squint test: do the materials separate by value, not only by hue?
2. Is any large face a single flat colour, or covered in evenly spread noise?
3. Are all colours from your ramps?
4. Are tops lighter than bottoms on every upright face?
