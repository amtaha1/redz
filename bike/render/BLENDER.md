# Re-rendering the bike in Blender

The bike section of the site (`docs/index.html`, `site/Main.dc.html`) plays pre-rendered
frames of the motorcycle. They are currently rendered with three.js (`bike.html` driven by
`drive.js`). This note is the brief for rebuilding the same shots in Blender (Cycles) for
real reflections, volumetric headlight beams and light that falls on the ground.

## What must stay the same

The page depends on the framing of every frame, so the cameras must match exactly:

- **Frame size:** 1600 × 1068, PNG with a transparent background (RGBA). The page draws the
  frames over black, so anything that isn't the bike, its beams, its ground light or its
  shadow must be transparent (use Film → Transparent; put the ground shadow and the beam
  pools on a shadow-catcher plane).
- **Frame lists** (all in this folder). Render the finer set: the user asked for more
  frames so the scroll animation is smooth.
  - `job_full2.json`: 239 frames `g000`–`g238` → `out/full2/gNNN.png`. The same turn as
    `job_full.json`, in steps half the size (about 1.5° instead of 3°): every old frame plus
    one halfway between each pair (old `fNNN` = new `g(2·NNN)`).
  - `job_spin2.json`: 180 frames `t000`–`t179` (the 360° turn) → `out/spin2/tNNN.png`.
    The same path as `job_spin.json`, about 2° per frame instead of 6°.
  - `job_hi10.json`: 3 close-ups, each a 420 × 320 crop of a frame rendered at 10×
    (4200 × 3200) → `out/hi10/fNNN.png`. Crop `{x, y, s}` is in 1600 × 1068 frame pixels.
    These keep their old names (f025, f060, f110).
  - The old lists (`job_full.json`, 120 frames; `job_spin.json`, 60 frames) still work
    with the installer if the finer set is too slow to render.
  - Test first with `g000`, `g050`, `t000`, `t090`.
- **Render time:** 422 frames in all. Keep samples modest (with denoising on) so a frame
  takes well under a minute; the page shows them at most about 1600 px wide.
- **The look** is in each job's `look` block: the paint, the hidden parts, the dark chrome,
  the fit, the tank logo decal and the lamps.

## Camera convention (from `bike.html`, `renderFrame`)

Units are metres, y is up, and the bike runs along z with the front toward +z.

```
a = az in radians, e = el in radians, target t = (tx, ty, tz)
camera position = (t.x - dist·cos(e)·cos(a),  t.y + dist·sin(e),  t.z + dist·cos(e)·sin(a))
camera looks at t; vertical field of view = fov degrees
```

- `az = 0` puts the camera on the bike's left (−x); negative az moves it toward the rear.
- `ox`, `oy` shift the image (lens shift), as a fraction of the frame width and height:
  three.js `setViewOffset(W, H, -ox·W, -oy·H, W, H)`. In Blender that is roughly
  `shift_x = ox`, `shift_y = -oy·(H/W)`, with the sensor fit set to horizontal. Check it by
  overlaying one Blender frame on the matching three.js frame in `bike/frames/`.
- Blender is z-up: convert (x, y, z) from three.js to (x, −z, y), or import the glTF (the
  importer does that conversion) and apply the same conversion to the camera.

## The model and its look

- **Model:** `police/scene.gltf`, "Harley-Davidson Police" by Comrade1280 on Sketchfab,
  CC BY 4.0. Keep the credit in the site footer and in the README.
- **Hide:** the material `police` (the lettering on the windshield and saddlebags), and the
  meshes `floor`, `Object_202`, `Object_121`, `Object_123`, `Object_125` and `Object_118`
  (the beacon and its pole).
- **Fit:** scale so the visible length along z is 2.561 m, centre x at 0, centre z at
  −0.1294, wheels on y = 0.
- **Paint:** material `main_color` in the identity red `#C60000`, and only that red: the
  user asked for the brand red throughout the site. Let the lighting do the shading, and
  skip the darkening step in `tools/install.py` (call `put` without `darken`, or with
  k = 0).
- **Dark metal:** materials `chrome` and `side_wall` set to `#121212`, metalness 0.35,
  roughness 0.16.
- **Tank logo:** `police/redz_logo.png` projected onto `main_color`, one per side, centred
  on the `trunk_logo` mesh. Size 0.07 m, shifted by (0, −0.015, +0.045). Off-white tint
  `#ddd3bf`, roughness 0.4, light clearcoat. Then hide the original `trunk_logo`.
- **Lamps:** colour `#e3ecff`. The lens glass meshes `Object_169` and `Object_175` glow.
  - Main lamp at (0.042, 0.962, 0.598), pointing along (0.387, −0.62, 0.918).
  - Two side lamps at (−0.123, 1.005, 0.652) and (0.181, 0.886, 0.512), aimed the same way.
  - In Cycles: spot lights with a light volume scatter (thin haze) so the beams show, and
    the shadow catcher so the light falls on the ground. The user approved the look of the
    current three.js beams, so match their strength and reach: about 2 m long, soft edges.

## What the user wants from the lighting (their notes on the browser renders)

- **Light that lives in the 3D scene.** The headlights must be real lights that light the
  road and anything in front of them, with the wheel and fender casting shadows into the
  light. Don't use painted cones: seen head-on in the 360° turn they read as grey smoke. If
  you add haze for visible beams, keep it thin, and check the front-facing turn frames
  (`s015`–`s030`) in particular.
- **The light shows on the ground and on the shadow.** The road catches the headlight light
  and the bike's shadow (a shadow-catcher plane that keeps both the shadow and the light).
- **Lighting fixed in the world.** The key light and the environment (an HDRI or a studio
  setup) stay put while the camera moves, so the reflections and highlights slide across
  the paint and chrome as the bike turns. Don't attach the key light to the camera (the
  browser renders did, which is why their reflections never changed).
- **No smoke or dust.** The user asked for it to be removed.

## After rendering

1. Put the PNGs in `out/full2`, `out/spin2` and `out/hi10` here.
2. From the repo root run `python3 bike/render/tools/install.py` (needs Pillow). It finds
   `out/full2` and installs the finer set: master frames in `bike/frames2`, site copies in
   `docs/assets`, the frame list and close-ups in both pages, and `data-full="239"` on the
   bike canvas, which tells the page how the list is laid out. No darkening: the frames go
   in as rendered, in the identity red.
3. The exhaust tip positions in `data-ex` on the bike canvas came from these same cameras,
   so they stay valid while the framing matches.
4. Check the page (`docs/`, any static server), then commit and push to
   `claude/tender-mccarthy-sd5r58`.
