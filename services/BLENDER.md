# Rendering the Services ring in Blender

The Services section (`<section id="services">` in `docs/index.html` and
`site/Main.dc.html`) shows four red letter blocks, R, E, D and Z, standing in a ring. As
you scroll through the four services, the ring turns a quarter at a time to face the
active service in the list. Today the browser builds the blocks live from flat CSS planes.
The user wants this part rendered in Blender as well, like the bike and the hero (see
`bike/render/BLENDER.md` and `hero/BLENDER.md`).

## The geometry

Sizes are in CSS px. Using 100 px = 1 Blender unit keeps the numbers simple.

- **Four blocks.** Each face is 200 × 200 and each block is only **80 deep** (the
  `.rz-thin` class). Each is its letter shape extruded through the 80 depth, with the same
  letter paths as the hero (`.rz-kr`, `.rz-ke`, `.rz-kd`, `.rz-kz` in the page CSS, y down).
  The slots are cut right through.
- **The ring.** Block i (R, E, D, Z for i = 0 to 3) is turned `rotateY(90°·i)` and then
  moved `translateZ(150px)` outward from the centre: four blocks on the sides of a square
  around a vertical axis, letters facing out.
- **Shadow.** A soft round shadow about 660 px wide, 150 px below the centre.

## The motion (from `_s_services`)

```
ring tilt rx = -16°  (plus a slight mouse and idle sway that won't be rendered)
ring turn ry = -90°·r - 24° - (1 - e)·150°
  r: 0 → 3 as you scroll, in smooth steps at p = 0.25, 0.5 and 0.75
  e: the entrance, 0 → 1 as the section scrolls in (the ring spins in by 150°)
```

All of these angles fall within one full turn of the ring. So render **one full 360° turn
at a fixed tilt** and let the page choose the frame for the current angle. The page will
keep doing the position, the scale and the entrance zoom in 2D, as it does for the bike.

## What to render

- **Frames:** 120 frames, `v000`–`v119`, with the ring turned by `ry = −3°·n` (n = 0 to
  119) under `rx = −16°`. Camera straight on, about 17 units away, as in the hero brief.
- **Image:** 1400 × 1400, transparent background, ring centred, shadow on a
  shadow-catcher plane.
- **Look:** keep them **red**, as the user's screenshot shows: brand red `#C60000`, a
  glossy painted finish with clear highlights, and darker red inside the slots.
- **Light fixed in the world:** the camera and lights stay still while the ring turns, so
  highlights slide over the faces. Use a soft key from the upper left, a gentle fill, and
  a warm rim from behind (the page has a red glow at the top right).
- **Camera focus (the user's direction for the 3D sections):** shallow depth of field,
  focused on the front block, so the blocks on the far side of the ring fall soft.
- **Render a test first:** v000 (R facing), v015 (between R and E) and v030 (E facing).
  Show them to the user next to a screenshot of the live section, and wait for approval.

## Output

Put the frames in `services/frames/vNNN.png`, commit them with the Blender script, and push
to `claude/tender-mccarthy-sd5r58`. The "App review" cloud session hooks the frames into
the page: a canvas in place of the CSS blocks, choosing the frame from the ring's angle.

Order of work: the bike, then the hero, then this.
