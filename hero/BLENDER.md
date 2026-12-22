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

## The motion the user wants (this replaces the plain turn above)

The user's direction: **the letter blocks fly, as in an earlier version, not just rotate**,
in better light, with the camera's focus blurring in a real 3D scene. The formulas above
are only today's live turn; use them for the start pose and the timing of the closing.

- **Start (p = 0):** the four blocks hang apart in deep space at different distances from
  the camera, each turned at its own angle, e.g. R up-left and near, E up-right and far,
  D low-left and mid, Z low-right and near. Spread them about 2–4 block widths apart, with
  a slow idle drift.
- **Flight (p 0 → 0.6):** as you scroll, each block flies on its own curved path toward
  the mark's position, tumbling and settling its rotation. Stagger them so they don't
  arrive together (e.g. Z first, then R, E, D). Meanwhile the whole formation makes the
  slow quarter-to-half turn (the rx and ry above), so the light slides over every block.
- **Lock (p 0.6 → 0.83):** the blocks slot into the 2 × 2 mark: a small overshoot and
  settle, the gap closing from 105.5 to 99.6 as above. They end straight on (rx and ry
  both 0), blending to brand red `#C60000`.
- **Camera and focus:** a real camera with depth of field (Cycles DOF, an aperture around
  f/1.8 at this scale). The focus follows whichever block is nearest its landing spot, so
  near and far blocks blur and come into focus as they fly in. At the lock the whole mark
  is sharp. Add a slight camera drift for life, but finish exactly straight on.
- **Light:** fixed in the world. A soft key from the upper left, a red rim light from
  behind (echoing the page's red glow), and a dark studio environment for reflections on
  the satin black. Optionally add a very thin haze so the rim light reads in depth.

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
- **Render a test first:** frames h000 (scattered, with focus blur), h075 (mid-flight) and h149 (locked). Show them to the user next to a
  screenshot of the live page at the same scroll points, and wait for their approval.

## Second pass (the user's notes on the first render)

The first 150 frames are on the page. The user reviewed them and asked for three fixes;
re-render the whole set with these:

1. **In-between frames: 300 instead of 150.** Same p range (0 to 0.83), evenly spaced,
   named `h000`–`h299`. The scroll then steps half as far between frames, so the flight
   reads as smooth motion rather than jumps.
2. **Blocks must never pass through each other.** In the first render, blocks slide
   inside one another during the flight (the user's screenshot shows R and E
   overlapping). Fix the paths, not the camera:
   - give each block its own lane in depth and height until late in the flight, so their
     paths don't cross;
   - bring them in one at a time (Z, then R, then E, then D) so each lands before the
     next comes close;
   - only the last 10–15% of each path closes into the mark, from outside the mark
     toward its slot, never through a block that has already landed;
   - check it in the script: for every frame, test the blocks' bounding boxes (or the
     meshes with a BVH overlap test) and print any frame where two blocks intersect. It
     must print nothing before you render.
3. **Nothing may touch the image edge (the "black line" and the "cut" block).** The
   page draws each frame as a square. Where anything in a frame reaches the image
   border, it ends in a straight line on the page: the early frames have a faint dark
   haze (alpha up to about 60 of 255) along the left edge, and a flying block is cut off
   where it leaves the frame. So:
   - keep the blocks, their blur and their shadows inside the central 80% of the image
     in every frame (pull the start positions in, or the camera back, keeping the last
     frame the same size: the mark is 423 px wide in a 1300 px field at the lock);
   - make the outer 10% of the image fully transparent: no haze, shadow catcher or
     world light there (alpha 0 at the border);
   - check it in the script: after rendering, read the alpha of the outer 4 px of every
     frame and print any frame where it is above 2.

   The page already softens the frame edges a little as a stopgap, but a block that
   leaves the frame still looks cut, so this has to be fixed in the render.

Keep everything else the same (size 2000 × 2000, the look, the lock and the red at the
end). Render tests h000, h150 and h299 first and show them to the user next to the
first-pass frames.

## Putting it on the page

The output goes to `hero/frames/hNNN.png`. The hookup on the page (a canvas in place of the
CSS blocks while p < 0.83, drawn at the mark's position and scale, then the existing live
red mark for the zoom) is done in the "App review" cloud session once the frames are pushed.
Commit the frames (as PNG or high-quality WebP) and the Blender script, and push to
`claude/tender-mccarthy-sd5r58`.

Note for the user: the live mark currently also leans a little toward the mouse and sways
gently while idle. Pre-rendered frames can't follow the mouse, so that small tilt goes; a
slight 2D drift can stand in for it.
