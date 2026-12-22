# Rendering the hero mark in Blender

The hero (`<section id="top">` in `docs/index.html` and `site/Main.dc.html`) shows four
blocks carved with R, E, D and Z. Today the browser builds them live from CSS planes: while
they turn they are white outlines on the page colour, and when they close up they turn solid
red and the camera zooms into the red. The user wants the turning part rendered in Blender
as **solid lit blocks**: real material, light, reflections and a soft shadow. Pre-render it
as frames, like the bike section (`bike/render/BLENDER.md`).

## The geometry

All sizes are CSS px. Using 100 px = 1 Blender unit keeps the numbers simple.

- **Four blocks, each 200 × 200 × 200.** Each is its letter's face shape extruded through
  the full 200 depth: the letters are thin slots cut right through the block. The face
  shapes are the `clip-path:path(evenodd, ...)` strings of `.rz-kr`, `.rz-ke`, `.rz-kd` and
  `.rz-kz` in the page CSS, in a 200 × 200 box with y pointing down. The `...b` versions
  are the mirrored backs, so extruding the front shape is enough.
- **Layout (CSS y down):** R top-left, E top-right, D bottom-left, Z bottom-right. Block
  centres sit at (±gp·sep, ±gp·sep, 0), where `gp` is 105.5 while turning, closing to 99.6
  when they join.
- **Ground shadow:** a soft radial shadow about 680 px wide, 330 px below the centre (the
  `data-shadow` element).

## The motion (from `_s_hero` in the page script)

`p` runs 0 → 1 as you scroll through the section. Helpers: `ss(a, b, x)` is a smoothstep
from a to b; `eio` is ease-in-out; `lerp(a, b, t) = a + (b − a)·t`.

```
b    = eio(ss(0.36, 0.72, p))
bell = sin(π · ss(0, 0.7, p))
rx   = lerp(-24, 0, b)                                  degrees, CSS rotateX
ry   = lerp(-34, 0, b) − 360 · eio(ss(0, 0.6, p))       degrees, CSS rotateY
sep  = 1 + 0.14 · bell · (1 − b)                        blocks breathe apart, then close
gp   = lerp(105.5, 99.6, eio(ss(0.74, 0.83, p)))        the final close-up
```

The whole group uses `rotateX(rx) rotateY(ry)` in CSS order, with y down and +z toward the
viewer. Perspective: the stage has `perspective: 1500px`, and the mark is scaled by about
0.8–1.0 on a desktop, so a camera about 1700 px (17 units) from the mark's centre, looking
straight at it, matches well.

## What to render

- **Frames:** p from 0 to 0.83 (the moment the blocks join and turn solid), 150 frames
  evenly spaced in p, named `h000`–`h149`.
- **Image:** 1400 × 1400, transparent background (Film → Transparent), the mark centred,
  plus the shadow on a shadow-catcher plane. The page keeps doing the layout (position,
  scale and the zoom), so frames contain only the mark and its shadow.
- **Look (approved direction: solid lit blocks):** satin near-black blocks (a dark
  charcoal, slightly glossy), with the cut letter slots showing depth and catching light.
  The page's red glow sits behind them. Over the last frames (p 0.74 → 0.83, while the
  blocks close up) the material blends to the brand red `#C60000`. The last frame must
  then match the live flat red mark the page switches to, seen straight on, with rx and ry
  both at 0.
- **Lighting fixed in the world:** a key light and an environment that don't move with the
  camera, so highlights slide over the blocks as they turn. Keep a red rim light from
  behind to echo the glow.
- **Render a test first:** frames h000, h075 and h149. Show them to the user next to a
  screenshot of the live page at the same scroll points, and wait for their approval.

## Putting it on the page

The output goes to `hero/frames/hNNN.png`. The hookup on the page (a canvas in place of the
CSS blocks while p < 0.83, drawn at the mark's position and scale, then the existing live
red mark for the zoom) is done in the "App review" cloud session once the frames are pushed.
Commit the frames (as PNG or high-quality WebP) and the Blender script, and push to
`claude/tender-mccarthy-sd5r58`.

Note for the user: the live mark currently also leans a little toward the mouse and sways
gently while idle. Pre-rendered frames can't follow the mouse, so that small tilt goes; a
slight 2D drift can stand in for it.
