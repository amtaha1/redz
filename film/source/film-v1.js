/* THE REDZ COMMUNICATION — "MAKE YOUR MARK."  15-second motion identity film.
   Everything on screen is a pure function of time: window.seek(t) draws the frame at t seconds.
   No CSS animation, no timers, no accumulated state, no unseeded randomness. */
'use strict';
function startFilm(THREE, opts) {
  opts = opts || {};
  const SC = opts.scale || 1;                       // pixel scale (2 = 3840 × 2160 hero frames)
  const W = 1920, H = 1080, CX = 960, CY = 540, DUR = 15;
  const RED = '#C60000', BLACK = '#141414', WHITE = '#E9E7E2';

  /* ---------------- maths: exponential easing and a critically damped spring ---------------- */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (t, t0, d) => clamp((t - t0) / d);
  const E10 = Math.pow(2, -10);
  const expoOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (1 - Math.pow(2, -10 * x)) / (1 - E10));
  const expoIn = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (Math.pow(2, 10 * x - 10) - E10) / (1 - E10));
  const expoInOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? expoIn(2 * x) / 2 : 0.5 + expoOut(2 * x - 1) / 2);
  // step response of a critically damped spring (no overshoot), normalised to land exactly on 1
  const spring = (x, w = 9) => { if (x <= 0) return 0; if (x >= 1) return 1; const f = (u) => 1 - (1 + w * u) * Math.exp(-w * u); return f(x) / f(1); };
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

  /* ---------------- the REDZ geometry: the supplied vector paths, untouched ---------------- */
  // signature angle: the R's leg, (33.204, 50.496) in logo units = 56.67° from horizontal
  const _l = Math.hypot(33.204, 50.496);
  const DIR = [33.204 / _l, 50.496 / _l];            // along the cut (screen, y down)
  const NRM = [DIR[1], -DIR[0]];                     // across the cut (right and up)
  const poly = (s) => 'M' + s.trim().split(/\s+/).join('L') + 'Z';
  const LOGO = {
    R: { d: 'M552.246,424.459v-6.193h56.921v6.193H552.246z M519.042,508.301h65.354l-33.204-50.496h7.601l33.204,50.496h44.577v-49.543h-22.663v-6.193h22.663V390.16H519.042V508.301z', box: [519.042, 390.16, 117.532, 118.141] },
    E: { d: poly('643.426,508.301 760.958,508.301 760.958,473.049 675.576,473.049 675.576,466.856 741.984,466.856 741.984,431.604 675.576,431.604 675.576,425.411 760.958,425.411 760.958,390.16 643.426,390.16'), box: [643.426, 390.16, 117.532, 118.141] },
    D: { d: 'M572.538,607.863v-68.598h6.852v68.598H572.538z M519.042,632.635h85.382l32.15-29.059v-60.023l-32.15-29.059h-85.382V632.635z', box: [519.042, 514.494, 117.532, 118.141] },
    Z: { d: poly('643.426,632.635 760.958,632.635 760.958,580.948 670.832,610.96 670.832,604.484 760.958,574.472 760.958,514.494 643.426,514.494 643.426,566.18 732.497,536.169 732.497,542.644 643.426,572.656'), box: [643.426, 514.494, 117.532, 118.141] },
    THE: { d: 'M568.936,376.982v-17.991h15.265v3.271h-10.358v4.089h8.45 v3.271h-8.45v4.089h10.358v3.271H568.936z M543.442,376.982v-17.991h4.907v7.36h7.633v-7.36h4.907v17.991h-4.907v-7.36h-7.633v7.36 H543.442z M519.582,358.991h16.628v3.271h-5.861v14.72h-4.907v-14.72h-5.86V358.991z', box: [519.582, 358.991, 64.619, 17.991] },
    COMM: { d: 'M755.331,664.598v-4.927h4.928v4.927H755.331z M724.887,664.598v-18.068h7.229l3.613,11.717l3.614-11.717h7.228v18.068h-4.927v-11.498l-3.998,11.498h-3.833l-3.997-11.498 v11.498H724.887z M695.474,664.598v-18.068h7.226l3.613,11.717l3.616-11.717h7.226v18.068h-4.928v-11.498l-3.998,11.498h-3.833 l-3.995-11.498v11.498H695.474z M682.812,655.564c0-3.1-2.021-5.612-4.517-5.612s-4.517,2.512-4.517,5.612s2.022,5.612,4.517,5.612 S682.812,658.664,682.812,655.564z M687.74,655.564c0-5.216-4.226-9.444-9.444-9.444c-5.216,0-9.445,4.228-9.445,9.444 s4.229,9.444,9.445,9.444C683.514,665.008,687.74,660.78,687.74,655.564z M661.119,651.712c-1.816-4.07-6.234-6.314-10.594-5.384 c-4.357,0.929-7.474,4.779-7.474,9.236c0,4.457,3.117,8.307,7.474,9.236c4.36,0.93,8.778-1.314,10.594-5.384v-1.554h-4.503 c-0.872,2.416-2.986,3.744-5.067,3.189c-2.082-0.553-3.57-2.84-3.57-5.487c0-2.646,1.488-4.933,3.57-5.487 c2.081-0.556,4.195,0.773,5.067,3.189h4.503V651.712z', box: [643.051, 646.12, 117.208, 18.888] },
  };
  for (const k in LOGO) LOGO[k].path = new Path2D(LOGO[k].d);
  // the cuts of each letter, as they slot into its solid block (logo units, edge-attached cuts run 2 units past the edge)
  const CUTS = {
    R: [
      { p: [[551.192, 457.805], [558.793, 457.805], [593.312, 510.301], [585.711, 510.301]], o: [588.854, 510.301], a: [-DIR[0], -DIR[1]], len: 62.5 },
      { p: [[552.246, 418.266], [609.167, 418.266], [609.167, 424.459], [552.246, 424.459]], o: [552.246, 421], a: [1, 0], len: 56.921 },
      { p: [[613.911, 452.565], [638.574, 452.565], [638.574, 458.758], [613.911, 458.758]], o: [638.574, 455], a: [-1, 0], len: 24.663 },
    ],
    E: [
      { p: [[762.958, 425.411], [675.576, 425.411], [675.576, 431.604], [741.984, 431.604], [741.984, 466.856], [675.576, 466.856], [675.576, 473.049], [762.958, 473.049]], o: [762.958, 449], a: [-1, 0], len: 87.382 },
    ],
    D: [
      { p: [[602.211, 512.494], [638.574, 512.494], [638.574, 545.361]], o: [638.574, 512.494], a: [-0.6705, 0.7418], len: 24.2 },
      { p: [[602.211, 634.635], [638.574, 634.635], [638.574, 601.768]], o: [638.574, 634.635], a: [-0.6705, -0.7418], len: 24.2 },
      { p: [[572.538, 539.265], [579.39, 539.265], [579.39, 607.863], [572.538, 607.863]], o: [575, 539.265], a: [0, 1], len: 68.598 },
    ],
    Z: [
      { p: [[762.958, 573.806], [670.832, 604.484], [670.832, 610.96], [762.958, 580.282]], o: [762.958, 577], a: [-0.9488, 0.3159], len: 97 },
      { p: [[641.426, 566.854], [732.497, 536.169], [732.497, 542.644], [641.426, 573.33]], o: [641.426, 570], a: [0.9476, -0.3193], len: 96 },
    ],
  };
  // the logo's block area (241.916 × 242.475) becomes the 480 px square of the opening
  const LS = 480 / 242.475, LCX = 519.042 + 241.916 / 2, LCY = 390.16 + 242.475 / 2;
  const lx = (x) => CX + (x - LCX) * LS, ly = (y) => CY + (y - LCY) * LS;
  const LB = {}; for (const k of ['R', 'E', 'D', 'Z']) { const b = LOGO[k].box; LB[k] = [lx(b[0]), ly(b[1]), b[2] * LS, b[3] * LS]; }

  /* ---------------- module grid: 120 px cells, gaps at the logo's slit ratio ---------------- */
  const CELL = 120, GAP = 6.6, MOD = CELL - GAP, IN = GAP / 2;
  const cellRect = (x, y) => [x + IN, y + IN, MOD, MOD];
  // bar 3: two masses (3 × 2 and 4 × 2 modules) and the red bridge between them
  const MASS_L = [], MASS_R = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) MASS_L.push([360 + c * CELL, 420 + r * CELL]);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) MASS_R.push([1080 + c * CELL, 420 + r * CELL]);
  const CENTER_MOD = cellRect(900, 480);
  const BRIDGE = [716.7, 483.3, 1083.3 - 716.7, MOD];
  // bar 4: a 9 × 5 grid; the cross (row 2, column 4) is left open for the red voices
  const GX = 420, GY = 240, gx = (c) => GX + c * CELL, gy = (r) => GY + r * CELL;
  const QUAD = [];   // the 32 black positions, each tagged with its quadrant
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if (r !== 2 && c !== 4) QUAD.push({ c, r, q: (r < 2 ? 0 : 2) + (c < 4 ? 0 : 1) });
  // where the masses' modules go in the grid (a 60 px step each way), and which grid positions rise from the floor
  const massToGrid = (m, west) => { const [x, y] = m; return [x + (west ? 60 : -60), y === 420 ? 360 : 600]; };
  const MOVERS = [...MASS_L.map((m) => ({ from: m, to: massToGrid(m, true) })), ...MASS_R.map((m) => ({ from: m, to: massToGrid(m, false) }))];
  const RISERS = QUAD.filter((q) => !MOVERS.some((m) => m.to[0] === gx(q.c) && m.to[1] === gy(q.r)));
  // the twelve voices, ring by ring outward from the centre
  const RINGS = [[[3, 2], [5, 2], [4, 1], [4, 3]], [[2, 2], [6, 2], [4, 0], [4, 4]], [[1, 2], [7, 2]], [[0, 2], [8, 2]]];
  const RING_T = [7.0, 7.125, 7.5, 7.625];
  // bar 5: landscape heights, tallest along the channel
  const landH = (c, r) => 120 + 52 * ((5 - Math.abs(4 - c)) + (3 - Math.abs(2 - r))) + ((c * 7 + r * 5) % 3) * 18;

  /* ---------------- canvases ---------------- */
  const cv2 = document.getElementById('c2'), cvg = document.getElementById('gl'), cvn = document.getElementById('gr');
  for (const c of [cv2, cvg, cvn]) { c.width = W * SC; c.height = H * SC; }
  const ctx = cv2.getContext('2d');
  const gctx = cvn.getContext('2d');

  /* ---------------- grain: seeded, fine, one pattern per output frame ---------------- */
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const GT = 512 * SC, grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = GT;
  { const g = grainTile.getContext('2d'), im = g.createImageData(GT, GT), rnd = mulberry(1977);
    for (let i = 0; i < GT * GT; i++) { const v = (rnd() + rnd() + rnd() - 1.5) * 0.66; const c = Math.round(128 + v * 84); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = c; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); }
  function drawGrain(t) {
    const f = ((Math.round(t * 60) % 900) + 900) % 900, r = mulberry(4242 + f * 7919);
    const ox = Math.floor(r() * GT), oy = Math.floor(r() * GT);
    gctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = -oy; y < H * SC; y += GT) for (let x = -ox; x < W * SC; x += GT) gctx.drawImage(grainTile, x, y);
  }

  /* ---------------- typography: Geist 500 / 700 / 900 ---------------- */
  function setType(c, w, F, track) { c.font = w + ' ' + F + 'px Geist'; c.letterSpacing = (track * F).toFixed(2) + 'px'; c.fontKerning = 'normal'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; }
  const metric = {};
  function measureWord(word, w, F, track) {
    const key = word + '|' + w + '|' + F + '|' + track; if (metric[key]) return metric[key];
    setType(ctx, w, F, track);
    const chars = [];
    for (let i = 0; i < word.length; i++) {
      const pen = ctx.measureText(word.slice(0, i + 1)).width - ctx.measureText(word[i]).width, m = ctx.measureText(word[i]);
      chars.push({ ch: word[i], pen, l: pen - m.actualBoundingBoxLeft, r: pen + m.actualBoundingBoxRight, asc: m.actualBoundingBoxAscent, adv: m.width });
    }
    const whole = ctx.measureText(word), H0 = ctx.measureText('H');
    return (metric[key] = { chars, width: whole.width, left: -whole.actualBoundingBoxLeft, right: whole.actualBoundingBoxRight, cap: H0.actualBoundingBoxAscent });
  }
  // the full stop is the spark: a small red square sized like Geist's own full stop
  function periodBox(F, w) { setType(ctx, w, F, 0); const m = ctx.measureText('.'); const s = m.actualBoundingBoxRight + m.actualBoundingBoxLeft; return { lsb: -m.actualBoundingBoxLeft, s }; }
  // draws a word with its ink edge on x (optical alignment), returns layout
  function wordAt(c, word, w, F, track, x, base, align) {
    const M = measureWord(word, w, F, track);
    let x0 = x - M.left;                               // ink edge on x
    if (align === 'right') x0 = x - M.right;
    if (align === 'center') x0 = x - (M.left + M.right) / 2;
    return { M, x0, base };
  }
  function fillWord(c, L, color) { setType(c, L.w, L.F, L.track); c.fillStyle = color; c.fillText(L.word, L.x0, L.base); }
  function makeLine(word, w, F, track, x, base, align, period) {
    const L = wordAt(ctx, word, w, F, track, x, base, align);
    Object.assign(L, { word, w, F, track });
    if (period) { const P = periodBox(F, w); const px = L.x0 + L.M.width + P.lsb; L.period = [px, base - P.s, P.s, P.s]; }
    return L;
  }

  /* ---------------- geometry helpers ---------------- */
  const tr = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
  const zoomPts = (p, z, ox = CX, oy = CY) => p.map(([x, y]) => [ox + (x - ox) * z, oy + (y - oy) * z]);
  function pathPoly(c, p) { c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
  function fillPoly(c, p, color) { c.beginPath(); pathPoly(c, p); c.fillStyle = color; c.fill(); }
  function rectPts(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // a band along the cut direction, `o` px across from the centre, `w` wide (used for slits, wipes and slices)
  function bandPts(o0, o1, cx = CX, cy = CY, L = 4000) {
    const p = (o, s) => [cx + NRM[0] * o + DIR[0] * s, cy + NRM[1] * o + DIR[1] * s];
    return [p(o0, -L), p(o1, -L), p(o1, L), p(o0, L)];
  }
  // half-plane on the far side of a moving edge: points with n·(p−c) < o
  const halfPlane = (o, cx = CX, cy = CY) => bandPts(-9000, o, cx, cy);

  /* ============================== BAR 1–2: the spark, the message ============================== */
  const F1 = 300, TRACK1 = -0.045;
  let IDEAS;   // layout, built after fonts load
  function sparkState(t) {
    const blade = expoOut(seg(t, 0.06, 0.34));
    const open = spring(seg(t, 0.5, 0.46), 8);
    const push = expoInOut(seg(t, 0.92, 0.8));
    return { blade, g: 26 + 88 * open + 112 * push, sh: 22 * open * (1 - push), Z: lerp(1, 4.6, push), push };
  }
  // the two halves of the square, split along the R's diagonal, separated by g and slid by sh
  function sparkPieces(st) {
    const h = 240, k = DIR[0] / DIR[1];
    const T = [CX - h * k, CY - h], B = [CX + h * k, CY + h];
    let A = [[CX - h, CY - h], T, B, [CX - h, CY + h]], Bp = [T, [CX + h, CY - h], [CX + h, CY + h], B];
    A = tr(A, -NRM[0] * st.g / 2 - DIR[0] * st.sh, -NRM[1] * st.g / 2 - DIR[1] * st.sh);
    Bp = tr(Bp, NRM[0] * st.g / 2 + DIR[0] * st.sh, NRM[1] * st.g / 2 + DIR[1] * st.sh);
    A = zoomPts(A, st.Z); Bp = zoomPts(Bp, st.Z);
    const gapQ = [A[1], Bp[0], Bp[3], A[2]];     // the opening between them
    return { A, B: Bp, gapQ };
  }
  // scene A of bar 1–2: red halves, the opening, IDEAS. (k = type scale, mask = type continues over red in off-white)
  function drawSparkScene(c, t, st, k, mask) {
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    if (st.blade < 1 && st.g <= 26.001 && st.Z === 1) {
      // beat 1: solid square, a blade draws the slit through it
      fillPoly(c, rectPts(CX - 240, CY - 240, 480, 480), RED);
      if (st.blade > 0) {
        const h = 240, k2 = DIR[0] / DIR[1], T = [CX - h * k2, CY - h], L = 480 / DIR[1];
        const e = [T[0] + DIR[0] * L * st.blade, T[1] + DIR[1] * L * st.blade];
        c.save(); c.beginPath(); c.rect(CX - 240, CY - 240, 480, 480); c.clip();
        fillPoly(c, [[T[0] - NRM[0] * 13 - DIR[0] * 40, T[1] - NRM[1] * 13 - DIR[1] * 40], [T[0] + NRM[0] * 13 - DIR[0] * 40, T[1] + NRM[1] * 13 - DIR[1] * 40], [e[0] + NRM[0] * 13, e[1] + NRM[1] * 13], [e[0] - NRM[0] * 13, e[1] - NRM[1] * 13]], WHITE);
        c.restore();
      }
      return;
    }
    const P = sparkPieces(st);
    fillPoly(c, P.A, RED); fillPoly(c, P.B, RED);
    // the type lives under the square: seen only through the opening, or (mask) in off-white across the red
    const drift = 44 * (1 - expoOut(seg(t, 0.95, 1.1)));
    c.save();
    c.translate(CX, CY); c.scale(k, k); c.translate(-CX + drift, -CY);
    const L = IDEAS;
    const pIn = expoOut(seg(t, 1.5, 0.24));          // the red full stop slides in along the cut
    const drawType = (col, perCol) => {
      fillWord(c, L, col);
      if (pIn > 0) { const [px, py, ps] = L.period, off = (1 - pIn) * 160; c.fillStyle = perCol; c.fillRect(px - DIR[0] * off, py - DIR[1] * off, ps, ps); }
    };
    c.restore();
    c.save(); c.beginPath(); pathPoly(c, P.gapQ); c.clip();
    c.translate(CX, CY); c.scale(k, k); c.translate(-CX + drift, -CY);
    drawType(BLACK, RED);
    c.restore();
    if (mask) {
      c.save(); c.beginPath(); pathPoly(c, P.A); pathPoly(c, P.B); c.clip();
      c.translate(CX, CY); c.scale(k, k); c.translate(-CX + drift, -CY);
      drawType(WHITE, WHITE);
      c.restore();
    }
  }

  // BECOME / MESSAGES. — the line layout of bar 2
  let L2a, L2b, F2;
  function scene2B(c, t, opts2) {
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    const sl = opts2 && opts2.messagesX != null ? opts2.messagesX : null;
    drawLetters(c, L2a, t, 0, 0);
    if (sl != null) drawLetters(c, L2b, t, sl, 6);
  }
  // letters one by one (so they can fill and compress into blocks in beat 8)
  function letterRects(L) { return L.M.chars.map((ch) => [L.x0 + ch.l, L.base - L.M.cap, ch.r - ch.l, L.M.cap]); }
  function drawLetters(c, L, t, dx, idx0) {
    setType(c, L.w, L.F, L.track); c.fillStyle = BLACK;
    L.M.chars.forEach((ch) => c.fillText(ch.ch, L.x0 + ch.pen + dx, L.base));
    if (L.period) { c.fillStyle = RED; c.fillRect(L.period[0] + dx, L.period[1], L.period[2], L.period[3]); }
  }
  // where the fourteen letters go: BECOME → left mass, MESSAGES → right mass, the full stop → the centre module
  function compressScene(c, t) {
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    const groups = [[L2a, MASS_L, 0], [L2b, MASS_R, 6]];
    for (const [L, mass, i0] of groups) {
      const rects = letterRects(L);
      setType(c, L.w, L.F, L.track);
      L.M.chars.forEach((ch, i) => {
        const k = i0 + i, f = expoOut(seg(t, 3.5 + 0.018 * k, 0.16)), m = spring(seg(t, 3.6 + 0.022 * k, 0.34), 9);
        const ink = rects[i], tgt = cellRect(mass[i][0], mass[i][1]);
        c.fillStyle = BLACK;
        if (m <= 0) {
          c.fillText(ch.ch, L.x0 + ch.pen, L.base);
          if (f > 0) { const cx = ink[0] + ink[2] / 2, cy = ink[1] + ink[3] / 2; c.fillRect(lerp(cx, ink[0], f), lerp(cy, ink[1], f), ink[2] * f, ink[3] * f); }
        } else {
          c.fillRect(lerp(ink[0], tgt[0], m), lerp(ink[1], tgt[1], m), lerp(ink[2], tgt[2], m), lerp(ink[3], tgt[3], m));
        }
      });
    }
    const pm = spring(seg(t, 3.66, 0.4), 9), pr = L2b.period;
    c.fillStyle = RED; c.fillRect(lerp(pr[0], CENTER_MOD[0], pm), lerp(pr[1], CENTER_MOD[1], pm), lerp(pr[2], MOD, pm), lerp(pr[3], MOD, pm));
  }
  // bar 3, flat: the masses and the bridge stretching out of the red module
  function massesScene(c, t) {
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    c.fillStyle = BLACK;
    for (const m of [...MASS_L, ...MASS_R]) { const r = cellRect(m[0], m[1]); c.fillRect(r[0], r[1], r[2], r[3]); }
    const u = expoOut(seg(t, 4.04, 0.34));
    const x0 = lerp(CENTER_MOD[0], BRIDGE[0], u), x1 = lerp(CENTER_MOD[0] + MOD, BRIDGE[0] + BRIDGE[2], u);
    c.fillStyle = RED; c.fillRect(x0, BRIDGE[1], x1 - x0, BRIDGE[3]);
  }

  /* ============================== 3D: bars 3–5 ============================== */
  let renderer, scene, cam, sun, amb, ground, matB, matR, matG, aoTex, pool = [];
  const SUN_DIR = (() => { const e = 26 * Math.PI / 180, h = [-DIR[0], DIR[1]]; return [h[0] * Math.cos(e), h[1] * Math.cos(e), Math.sin(e)]; })();
  const AMB = 0.62 * Math.PI, SUN = 0.38 * Math.PI / Math.sin(26 * Math.PI / 180);
  function initGL() {
    renderer = new THREE.WebGLRenderer({ canvas: cvg, antialias: true, preserveDrawingBuffer: true, alpha: false });
    renderer.setPixelRatio(SC); renderer.setSize(W, H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene(); scene.background = new THREE.Color(WHITE);
    cam = new THREE.OrthographicCamera(-960, 960, 540, -540, 1, 9000);
    sun = new THREE.DirectionalLight(0xffffff, SUN); sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; sun.shadow.radius = 1.5;
    Object.assign(sun.shadow.camera, { left: -1700, right: 1700, top: 1700, bottom: -1700, near: 10, far: 7000 });
    sun.position.set(SUN_DIR[0] * 3000, SUN_DIR[1] * 3000, SUN_DIR[2] * 3000); sun.target.position.set(0, 0, 0);
    scene.add(sun, sun.target);
    amb = new THREE.AmbientLight(0xffffff, AMB); scene.add(amb);
    matG = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 1, metalness: 0 });
    ground = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), matG); ground.receiveShadow = true; scene.add(ground);
    matB = new THREE.MeshStandardMaterial({ color: BLACK, roughness: 0.78, metalness: 0 });
    matR = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.78, metalness: 0 });
    // contact occlusion: a soft dark footprint under every block
    const a = document.createElement('canvas'); a.width = a.height = 256; const g = a.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(22px)'; g.fillStyle = '#fff'; g.fillRect(52, 52, 152, 152);
    aoTex = new THREE.CanvasTexture(a);
  }
  function chamferBox(w, d, h, c) {
    const a = w / 2, b = d / 2, e = h / 2;
    const V = (sx, sy, sz, k) => (k === 'x' ? [sx * a, sy * (b - c), sz * (e - c)] : k === 'y' ? [sx * (a - c), sy * b, sz * (e - c)] : [sx * (a - c), sy * (b - c), sz * e]);
    const T = [], S = [-1, 1], quad = (p0, p1, p2, p3) => { T.push([p0, p1, p2], [p0, p2, p3]); };
    for (const s of S) { quad(V(s, -1, -1, 'x'), V(s, 1, -1, 'x'), V(s, 1, 1, 'x'), V(s, -1, 1, 'x')); quad(V(-1, s, -1, 'y'), V(1, s, -1, 'y'), V(1, s, 1, 'y'), V(-1, s, 1, 'y')); quad(V(-1, -1, s, 'z'), V(1, -1, s, 'z'), V(1, 1, s, 'z'), V(-1, 1, s, 'z')); }
    for (const s1 of S) for (const s2 of S) {
      quad(V(s1, s2, -1, 'x'), V(s1, s2, 1, 'x'), V(s1, s2, 1, 'y'), V(s1, s2, -1, 'y'));
      quad(V(s1, -1, s2, 'x'), V(s1, 1, s2, 'x'), V(s1, 1, s2, 'z'), V(s1, -1, s2, 'z'));
      quad(V(-1, s1, s2, 'y'), V(1, s1, s2, 'y'), V(1, s1, s2, 'z'), V(-1, s1, s2, 'z'));
    }
    for (const sx of S) for (const sy of S) for (const sz of S) T.push([V(sx, sy, sz, 'x'), V(sx, sy, sz, 'y'), V(sx, sy, sz, 'z')]);
    const pos = new Float32Array(T.length * 9), nor = new Float32Array(T.length * 9);
    T.forEach((tri, i) => {
      let [p0, p1, p2] = tri;
      const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const cc = [(p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3, (p0[2] + p1[2] + p2[2]) / 3];
      if (n[0] * cc[0] + n[1] * cc[1] + n[2] * cc[2] < 0) { [p1, p2] = [p2, p1]; n = n.map((x) => -x); }
      const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l);
      [p0, p1, p2].forEach((p, j) => { pos.set(p, i * 9 + j * 3); nor.set(n, i * 9 + j * 3); });
    });
    return { pos, nor };
  }
  function getBlock(i) {
    if (!pool[i]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(132 * 3), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(132 * 3), 3));
      const mesh = new THREE.Mesh(geo, matB); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: aoTex, transparent: true, depthWrite: false }));
      ao.frustumCulled = false; ao.renderOrder = 1;
      scene.add(mesh, ao); pool[i] = { mesh, ao, key: '' };
    }
    return pool[i];
  }
  // a block in flat-screen coordinates: [x, y, w, d] footprint (screen px), h height, z0 base, color, optional roll
  function placeBlocks(list, depth) {
    list.forEach((b, i) => {
      const P = getBlock(i), h = Math.max(0.6, b.h), c = Math.min(2.4, h * 0.45, b.w * 0.2, b.d * 0.2);
      const key = b.w.toFixed(2) + ',' + b.d.toFixed(2) + ',' + h.toFixed(2);
      if (P.key !== key) { const g = chamferBox(b.w, b.d, h, c); P.mesh.geometry.attributes.position.array.set(g.pos); P.mesh.geometry.attributes.normal.array.set(g.nor); P.mesh.geometry.attributes.position.needsUpdate = P.mesh.geometry.attributes.normal.needsUpdate = true; P.key = key; }
      P.mesh.material = b.red ? matR : matB;
      const wx = b.x + b.w / 2 - CX, wy = CY - (b.y + b.d / 2);
      if (b.roll) {   // rolling east about the leading bottom edge
        const s = b.w, a = b.roll, px = wx + s / 2;
        P.mesh.position.set(px + (-s / 2) * Math.cos(a) + (s / 2) * Math.sin(a), wy, (s / 2) * Math.sin(a) + (s / 2) * Math.cos(a));
        P.mesh.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
      } else { P.mesh.position.set(wx, wy, (b.z0 || 0) + h / 2); P.mesh.quaternion.identity(); }
      P.mesh.visible = true;
      const m = 34, grounded = !(b.z0 > 1);
      P.ao.visible = grounded && b.h > 1;
      P.ao.position.set(P.mesh.position.x, wy, 0.35); P.ao.scale.set(b.w + m * 2.6, b.d + m * 2.6, 1);
      P.ao.material.opacity = 0.42 * clamp(b.h / 70) * depth;
    });
    for (let i = list.length; i < pool.length; i++) { pool[i].mesh.visible = false; pool[i].ao.visible = false; }
  }
  function setCamera(beta, alpha, zoom, tx, ty) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), alpha * Math.PI / 180)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), beta * Math.PI / 180));
    cam.quaternion.copy(q);
    const back = new THREE.Vector3(0, 0, 3000).applyQuaternion(q);
    cam.position.set(tx + back.x, ty + back.y, back.z);
    cam.zoom = zoom; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // flat-screen point (x, y) at height z → where it lands on screen now
  const _v = () => new THREE.Vector3();
  function proj(x, y, z) { const v = _v().set(x - CX, CY - y, z || 0).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  function setDepth(d) {
    for (const [m, col] of [[matB, BLACK], [matR, RED], [matG, WHITE]]) { m.emissive.set(col).multiplyScalar(1 - d); }
    sun.intensity = SUN * d; amb.intensity = AMB * d;
  }

  /* ---- the 3D timeline: blocks, camera and lighting from t ---- */
  function world3D(t) {
    const list = [];
    let beta, alpha, zoom, tx = 0, ty = 0, depth;
    if (t < 6) {
      // BAR 3 — the masses rise, the bridge connects them at the top
      const hm = 150 * expoInOut(seg(t, 4.62, 0.72));
      for (const m of [...MASS_L, ...MASS_R]) { const r = cellRect(m[0], m[1]); list.push({ x: r[0], y: r[1], w: r[2], d: r[3], h: hm }); }
      const tb = Math.min(hm, 46);
      list.push({ x: BRIDGE[0], y: BRIDGE[1], w: BRIDGE[2], d: BRIDGE[3], h: Math.max(0.6, tb), z0: hm - tb, red: true });
      const u = expoInOut(seg(t, 4.58, 1.05)), v = expoInOut(seg(t, 4.58, 1.42));
      beta = 52 * u; alpha = -22 * v; zoom = lerp(1, 0.96, v); depth = expoInOut(seg(t, 4.6, 0.62));
      tx = lerp(0, -10, v); ty = lerp(0, 40, v);
    } else if (t < 8) {
      // BAR 4 — the system: masses step into a 9 × 5 grid, the bridge becomes one red module, twelve voices rise
      const HG = 64;
      const hm = lerp(150, HG, expoInOut(seg(t, 6.0, 0.36)));
      MOVERS.forEach((mv, k) => {
        const s = spring(seg(t, 6.06 + 0.018 * k, 0.36), 9), x = lerp(mv.from[0], mv.to[0], s), y = lerp(mv.from[1], mv.to[1], s), r = cellRect(x, y);
        list.push({ x: r[0], y: r[1], w: MOD, d: MOD, h: hm });
      });
      RISERS.forEach((q, k) => { const h = HG * expoOut(seg(t, 6.16 + 0.011 * k, 0.32)); if (h > 0.3) { const r = cellRect(gx(q.c), gy(q.r)); list.push({ x: r[0], y: r[1], w: MOD, d: MOD, h }); } });
      const bu = expoInOut(seg(t, 6.0, 0.32)), bx0 = lerp(BRIDGE[0], CENTER_MOD[0], bu), bx1 = lerp(BRIDGE[0] + BRIDGE[2], CENTER_MOD[0] + MOD, bu);
      const bz = lerp(Math.max(0, 150 - 46), 0, expoInOut(seg(t, 6.04, 0.34))), bh = lerp(46, HG, expoInOut(seg(t, 6.1, 0.3)));
      list.push({ x: bx0, y: BRIDGE[1], w: bx1 - bx0, d: MOD, h: bh, z0: bz, red: true });
      RINGS.forEach((ring, ri) => ring.forEach(([c, r], k) => { const h = HG * spring(seg(t, RING_T[ri] + 0.03 * k, 0.24), 9); if (h > 0.3) { const rr = cellRect(gx(c), gy(r)); list.push({ x: rr[0], y: rr[1], w: MOD, d: MOD, h, red: true }); } }));
      const u = expoInOut(seg(t, 6.0, 2.0));
      beta = lerp(52, 57, u); alpha = lerp(-22, -31, u); zoom = lerp(0.96, 1.06, u); depth = 1; tx = lerp(-10, 0, u); ty = lerp(40, 70, u);
    } else {
      // BAR 5 — the landscape: rise, one red cube rolls through the channel, the quadrants slide apart and align
      const HG = 64, rise = (c, r) => expoInOut(seg(t, 8.0 + 0.028 * (Math.abs(4 - c) + Math.abs(2 - r)), 0.44));
      const flat = expoInOut(seg(t, 10.0, 0.46));
      QUAD.forEach((q) => {
        let x = gx(q.c), y = gy(q.r);
        const ns = q.r < 2 ? -1 : 1, ew = q.c < 4 ? -1 : 1;
        const trig = q.c < 4 ? 8.5 + 0.25 * q.c : 9.33 + 0.045 * (q.c - 5);
        y += ns * 60 * spring(seg(t, trig, 0.3), 9);
        x += ew * 60 * spring(seg(t, 9.52, 0.36), 9);
        const h = lerp(lerp(HG, landH(q.c, q.r), rise(q.c, q.r)), 0.6, flat), r = cellRect(x, y);
        list.push({ x: r[0], y: r[1], w: MOD, d: MOD, h });
      });
      // the reds of the cross sink, except the west end, which becomes the cube
      RINGS.forEach((ring, ri) => ring.forEach(([c, r]) => {
        if (c === 0 && r === 2) return;
        const h = HG * (1 - expoIn(seg(t, 8.0 + 0.04 * (3 - ri), 0.3)));
        if (h > 0.3) { const rr = cellRect(gx(c), gy(r)); list.push({ x: rr[0], y: rr[1], w: MOD, d: MOD, h, red: true }); }
      }));
      { const h = HG * (1 - expoIn(seg(t, 8.0, 0.3))); if (h > 0.3) list.push({ x: CENTER_MOD[0], y: CENTER_MOD[1], w: MOD, d: MOD, h, red: true }); }
      // the cube: grows to a full module cube, slides to its start mark, then rolls east four times on the 8ths
      const grow = expoInOut(seg(t, 8.05, 0.4)), x0 = lerp(gx(0) + IN, gx(0) + IN + 26.4, expoInOut(seg(t, 8.1, 0.36)));
      let k = 0, a = 0;
      for (let i = 0; i < 4; i++) { const s = seg(t, 8.5 + 0.25 * i, 0.21); if (s >= 1) k = i + 1; else if (s > 0) { a = expoInOut(s) * Math.PI / 2; k = i; break; } }
      const ch = lerp(lerp(HG, MOD, grow), 0.6, flat);
      const cube = { x: x0 + MOD * k, y: CENTER_MOD[1], w: MOD, d: MOD, h: ch, red: true };
      if (a > 0) cube.roll = a;
      list.push(cube);
      const u = expoInOut(seg(t, 8.0, 1.9));
      beta = lerp(57, 63, u); alpha = lerp(-31, -41, u); zoom = lerp(1.06, 0.9, u); tx = lerp(0, 10, u); ty = lerp(70, 120, u); depth = 1;
      if (t > 10) { beta = lerp(beta, 0, flat); alpha = lerp(alpha, 0, flat); zoom = lerp(zoom, 1, flat); tx = lerp(tx, 0, flat); ty = lerp(ty, 0, flat); depth = 1 - flat; }
    }
    return { list, beta, alpha, zoom, tx, ty, depth };
  }

  /* ---- type in the 3D bars: lines rising into their own slot, and leaving upward ---- */
  function slotLine(c, word, w, F, track, x, base, align, tIn, tOut, color) {
    const L = makeLine(word, w, F, track, x, base, align, false);
    const a = expoOut(seg(globalT, tIn, 0.38)), b = expoIn(seg(globalT, tOut, 0.26));
    if (a <= 0 || b >= 1) return L;
    const top = base - L.M.cap - F * 0.06, hgt = L.M.cap + F * 0.12;
    c.save(); c.beginPath(); c.rect(-10, top, W + 20, hgt); c.clip();
    c.translate(0, (1 - a) * hgt - b * hgt);
    fillWord(c, L, color || BLACK);
    if (word.endsWith('.')) {}
    c.restore();
    return L;
  }
  let globalT = 0;
  function overlay3D(c, t, Wd) {
    const F = 118, TR = -0.04;
    // copy, top-left / bottom-right: the frame's own diagonal
    slotLine(c, 'MESSAGES', 900, F, TR, 96, 96 + F * 0.72, 'left', 4.02, 5.98);
    slotLine(c, 'CONNECT.', 900, F, TR, 1824, 984, 'right', 5.5, 5.98);
    slotLine(c, 'ONE IDEA.', 900, F, TR, 96, 96 + F * 0.72, 'left', 6.08, 7.98);
    slotLine(c, 'MANY VOICES.', 900, F, TR, 1824, 984, 'right', 7.02, 7.98);
    slotLine(c, 'CREATE', 900, F, TR, 96, 96 + F * 0.72, 'left', 8.06, 10.0);
    slotLine(c, 'IMPACT.', 900, F, TR, 1824, 984, 'right', 9.5, 10.0);
    // bar 4: indexing and measurement on the ground plane
    if (t >= 6.45 && t < 8.3) drawMeasure(c, t, Wd);
  }
  function line(c, a, b, u) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u)); c.stroke(); }
  function drawMeasure(c, t, Wd) {
    const out = expoIn(seg(t, 8.0, 0.24)), HG = 64;
    c.save(); c.lineWidth = 1.5; c.strokeStyle = BLACK; c.fillStyle = BLACK;
    setType(c, 500, 15, 0.06);
    // grid axes: columns along the north edge, rows along the west edge
    const ua = expoOut(seg(t, 6.5, 0.32)) * (1 - out), ub = expoOut(seg(t, 6.58, 0.32)) * (1 - out);
    const nA = proj(gx(0), gy(0) - 30, 0), nB = proj(gx(9), gy(0) - 30, 0);
    if (ua > 0) {
      line(c, nA, nB, ua);
      for (let i = 0; i <= 9; i++) { const f = i / 9; if (f > ua) break; const p = proj(gx(i), gy(0) - 30, 0), q = proj(gx(i), gy(0) - 44, 0); line(c, p, q, 1); }
      for (let i = 0; i < 9; i++) { if ((i + 0.5) / 9 > ua) break; const p = proj(gx(i) + 60, gy(0) - 58, 0); c.textAlign = 'center'; c.fillText(String(i + 1).padStart(2, '0'), p[0], p[1]); }
    }
    if (ub > 0) {
      const wA = proj(gx(0) - 30, gy(0), 0), wB = proj(gx(0) - 30, gy(5), 0);
      line(c, wA, wB, ub);
      for (let i = 0; i <= 5; i++) { if (i / 5 > ub) break; const p = proj(gx(0) - 30, gy(i), 0), q = proj(gx(0) - 44, gy(i), 0); line(c, p, q, 1); }
      for (let i = 0; i < 5; i++) { if ((i + 0.5) / 5 > ub) break; const p = proj(gx(0) - 66, gy(i) + 64, 0); c.textAlign = 'center'; c.fillText(String.fromCharCode(65 + i), p[0], p[1]); }
    }
    // the voices: measured out from the one idea, ring by ring, then on to the edges of the frame
    const o = proj(CX, CY, HG);
    let n = 0;
    c.strokeStyle = RED; c.fillStyle = BLACK; c.lineWidth = 2;
    RINGS.forEach((ring, ri) => ring.forEach(([cc, rr], k) => {
      n++;
      const u = expoOut(seg(t, RING_T[ri] + 0.03 * k + 0.06, 0.26)) * (1 - out);
      if (u <= 0) return;
      const p = proj(gx(cc) + 60, gy(rr) + 60, HG);
      line(c, o, p, u);
      if (u > 0.98) { c.fillStyle = RED; c.fillRect(p[0] - 4, p[1] - 4, 8, 8); c.fillStyle = BLACK; c.textAlign = 'left'; c.fillText(String(n).padStart(2, '0'), p[0] + 10, p[1] - 10); }
    }));
    // reach: the four axes carry on to the frame
    const ur = expoOut(seg(t, 7.72, 0.3)) * (1 - out);
    if (ur > 0) {
      c.strokeStyle = BLACK; c.lineWidth = 1.2; c.setLineDash([2, 6]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = proj(CX + dx * 4.5 * CELL, CY + dy * 2.5 * CELL, 0), b = proj(CX + dx * 30 * CELL, CY + dy * 30 * CELL, 0);
        line(c, a, b, ur);
      }
      c.setLineDash([]);
    }
    c.restore();
  }

  /* ============================== BAR 6–7 and the loop: flat again ============================== */
  // the 32 modules at the end of bar 5 (flat), by quadrant
  function quadModuleRects() {
    return QUAD.map((q) => { const ns = q.r < 2 ? -1 : 1, ew = q.c < 4 ? -1 : 1; return { q: q.q, c: q.c, r: q.r, rect: cellRect(gx(q.c) + ew * 60, gy(q.r) + ns * 60) }; });
  }
  const QKEY = ['R', 'E', 'D', 'Z'];
  // each quadrant compresses into its letter block: its 4 × 2 modules close up into the block, gap by gap
  function compressedRect(m, u) {
    const B = LB[QKEY[m.q]], cc = m.c < 4 ? m.c : m.c - 5, rr = m.r < 2 ? m.r : m.r - 3;
    const sub = [B[0] + B[2] * cc / 4, B[1] + B[3] * rr / 2, B[2] / 4, B[3] / 2];
    // overlap neighbours by a hair at the end so the block is solid
    const pad = u > 0.999 ? 0.5 : 0;
    return [lerp(m.rect[0], sub[0] - pad, u), lerp(m.rect[1], sub[1] - pad, u), lerp(m.rect[2], sub[2] + 2 * pad, u), lerp(m.rect[3], sub[3] + 2 * pad, u)];
  }
  const CUT_LINES = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((j) => j * 250);
  let L6;
  function signatureScene(c, t) {
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    const mods = quadModuleRects();
    // cut lines: drawn by a blade from the top (beat 22), withdrawn (beat 25)
    const cutIn = (j) => expoOut(seg(t, 10.5 + 0.028 * j, 0.2)), cutOut = (j) => expoIn(seg(t, 12.0 + 0.02 * j, 0.24));
    const cutSeg = (j) => { const o = CUT_LINES[j], a = bandPts(o, o, CX, CY, 1400); const top = [CX + NRM[0] * o - DIR[0] * 1400, CY + NRM[1] * o - DIR[1] * 1400], L = 2800; return [top, cutIn(j), cutOut(j), L, o]; };
    c.save(); c.strokeStyle = BLACK; c.lineWidth = 1;
    for (let j = 0; j < CUT_LINES.length; j++) { const [top, a, b, L] = cutSeg(j); if (a <= 0 || b >= 1) continue; c.beginPath(); c.moveTo(top[0] + DIR[0] * L * b, top[1] + DIR[1] * L * b); c.lineTo(top[0] + DIR[0] * L * a, top[1] + DIR[1] * L * a); c.stroke(); }
    c.restore();
    // shapes
    const shapes = [];
    const red = (() => { const s = MOD * (1 - expoIn(seg(t, 11.5, 0.62))); return s > 0.2 ? [CX - s / 2, CY - s / 2, s, s] : null; })();
    if (red) { c.fillStyle = RED; c.fillRect(red[0], red[1], red[2], red[3]); shapes.push(red); }
    c.fillStyle = BLACK;
    mods.forEach((m) => {
      const dq = Math.abs(m.c - 4) + Math.abs(m.r - 2);
      const u = expoInOut(seg(t, 11.0 + 0.022 * (6 - dq), 0.86));
      const r = compressedRect(m, u); c.fillRect(r[0], r[1], r[2], r[3]); shapes.push(r);
    });
    // slits: the cut lines open as off-white channels wherever they cross a shape
    c.save(); c.beginPath(); shapes.forEach((r) => c.rect(r[0], r[1], r[2], r[3])); c.clip();
    for (let j = 0; j < CUT_LINES.length; j++) {
      const [top, a, b, L, o] = cutSeg(j); if (a <= 0 || b >= 1) continue;
      const wdt = 12 * (1 - b);
      const p0 = [top[0] + DIR[0] * L * b, top[1] + DIR[1] * L * b], p1 = [top[0] + DIR[0] * L * a, top[1] + DIR[1] * L * a];
      fillPoly(c, [[p0[0] - NRM[0] * wdt / 2, p0[1] - NRM[1] * wdt / 2], [p0[0] + NRM[0] * wdt / 2, p0[1] + NRM[1] * wdt / 2], [p1[0] + NRM[0] * wdt / 2, p1[1] + NRM[1] * wdt / 2], [p1[0] - NRM[0] * wdt / 2, p1[1] - NRM[1] * wdt / 2]], WHITE);
    }
    c.restore();
    // MAKE / YOUR / MARK. — each word cut in on its accent, reversed out of whatever it crosses
    const words = L6, ins = [10.5, 11.0, 11.5];
    words.forEach((L, i) => {
      const a = expoOut(seg(t, ins[i], 0.2)), b = expoIn(seg(t, 12.0 + 0.04 * i, 0.22));
      if (a <= 0 || b >= 1) return;
      // reveal: a diagonal edge sweeping left → right, removal: a second edge following it
      const top = L.base - L.M.cap - 30, bot = L.base + 30, x0 = L.x0 + L.M.left - 200, x1 = L.x0 + L.M.right + 200;
      const ex = lerp(x0, x1, a), bx = lerp(x0, x1, b);
      const clipQ = [[bx - (CY - top) * 0, top], [ex, top], [ex, bot], [bx, bot]];
      const skew = (y) => (y - L.base) * DIR[0] / DIR[1];
      const reg = [[bx + skew(top), top], [ex + skew(top), top], [ex + skew(bot), bot], [bx + skew(bot), bot]];
      c.save(); c.beginPath(); pathPoly(c, reg); c.clip();
      fillWord(c, L, BLACK); if (L.period) { c.fillStyle = RED; c.fillRect(L.period[0], L.period[1], L.period[2], L.period[3]); }
      c.beginPath(); shapes.forEach((r) => c.rect(r[0], r[1], r[2], r[3])); c.clip();
      fillWord(c, L, WHITE); if (L.period) { c.fillStyle = WHITE; c.fillRect(L.period[0], L.period[1], L.period[2], L.period[3]); }
      c.restore();
      // the blade: a red slit riding the leading edge
      if (a < 1) { c.save(); c.beginPath(); c.rect(0, top, W, bot - top); c.clip(); fillPoly(c, [[ex + skew(top) - 5, top], [ex + skew(top) + 5, top], [ex + skew(bot) + 5, bot], [ex + skew(bot) - 5, bot]], RED); c.restore(); }
    });
  }

  // the logo, as solid blocks with their cuts slotting in (beat 26)
  function logoTransform(c, z) { c.translate(CX, CY); c.scale(z, z); c.translate(-CX, -CY); c.translate(CX - LCX * LS, CY - LCY * LS); c.scale(LS, LS); }
  function cutPiece(c, cut, prog, color) {
    if (prog <= 0) return;
    c.save();
    // reveal the cut from its origin along its axis: clip to the strip [0, prog·len] along a
    const [ox, oy] = cut.o, [ax, ay] = cut.a, L = cut.len * prog, px = -ay, py = ax, F = 400;
    c.beginPath(); pathPoly(c, [[ox - ax * 4 + px * F, oy - ay * 4 + py * F], [ox + ax * L + px * F, oy + ay * L + py * F], [ox + ax * L - px * F, oy + ay * L - py * F], [ox - ax * 4 - px * F, oy - ay * 4 - py * F]]); c.clip();
    fillPoly(c, cut.p, color); c.restore();
  }
  const CUT_T = { R: [12.5, 12.56, 12.6], E: [12.625], D: [12.75, 12.75, 12.8], Z: [12.875, 12.9] };
  function logoScene(c, t) {
    // beat 25–28
    const inv = t >= 13.0;
    // red band opening along the R's diagonal from the centre (beat 27)
    const bw = 2400 * expoInOut(seg(t, 13.0, 0.46));
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    const band = bandPts(-bw / 2, bw / 2);
    const drawLogo = (fg, bg, exact) => {
      c.save(); logoTransform(c, 1);
      for (const k of QKEY) {
        if (exact) { c.fillStyle = fg; c.fill(LOGO[k].path, 'evenodd'); continue; }
        const b = LOGO[k].box; c.fillStyle = fg; c.fillRect(b[0], b[1], b[2], b[3]);
        CUTS[k].forEach((cut, i) => cutPiece(c, cut, expoOut(seg(t, CUT_T[k][i], 0.13)), bg));
      }
      c.restore();
    };
    const exact = t >= 13.0;
    drawLogo(BLACK, WHITE, exact);
    if (bw > 0) {
      c.save(); c.beginPath(); pathPoly(c, band); c.clip();
      c.fillStyle = RED; c.fillRect(-3000, -3000, W + 6000, H + 6000);
      drawLogo(WHITE, RED, true);
      c.restore();
    }
    // THE / COMM. slide out from behind the block (beat 28)
    const theU = expoOut(seg(t, 13.5, 0.32)), comU = expoOut(seg(t, 13.62, 0.32));
    c.save(); logoTransform(c, 1);
    if (theU > 0) { c.save(); c.beginPath(); c.rect(400, 300, 400, 390.16 - 300 - 0.5); c.clip(); c.translate(0, (1 - theU) * 34); c.fillStyle = WHITE; c.fill(LOGO.THE.path, 'evenodd'); c.restore(); }
    if (comU > 0) { c.save(); c.beginPath(); c.rect(600, 632.635 + 0.5, 300, 60); c.clip(); c.translate(0, -(1 - comU) * 34); c.fillStyle = WHITE; c.fill(LOGO.COMM.path, 'evenodd'); c.restore(); }
    c.restore();
  }
  // beats 29–30: the lockup breathes, then closes back into the red square
  function loopScene(c, t) {
    const push = 1 + 0.026 * smooth(seg(t, 14.0, 0.5)) * (1 - expoInOut(seg(t, 14.5, 0.5)));
    const close = expoInOut(seg(t, 14.5, 0.5));
    // the red field contracts from beyond the frame onto the 480 px square
    const half = lerp(1000, 240, close) * push;
    c.fillStyle = WHITE; c.fillRect(-3000, -3000, W + 6000, H + 6000);
    c.fillStyle = RED; c.fillRect(CX - half, CY - half, half * 2, half * 2);
    // the mark closes: each letter shrinks into its own block centre as the red takes it back
    const shrink = 1 - expoIn(seg(t, 14.5, 0.46));
    c.save(); logoTransform(c, push);
    c.save(); c.beginPath(); c.rect((CX - half - CX) / LS / push + LCX, (CY - half - CY) / LS / push + LCY, half * 2 / LS / push, half * 2 / LS / push); c.clip();
    for (const k of QKEY) {
      if (shrink <= 0) break;
      const b = LOGO[k].box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
      c.save(); c.translate(cx, cy); c.scale(shrink, shrink); c.translate(-cx, -cy); c.fillStyle = WHITE; c.fill(LOGO[k].path, 'evenodd'); c.restore();
    }
    c.fillStyle = WHITE; c.fill(LOGO.THE.path, 'evenodd'); c.fill(LOGO.COMM.path, 'evenodd');
    c.restore(); c.restore();
  }

  /* ============================== the frame at t ============================== */
  function layout() {
    IDEAS = makeLine('IDEAS', 900, F1, TRACK1, CX, 0, 'center', true);
    const cap = IDEAS.M.cap; IDEAS.base = CY + cap / 2; IDEAS.period[1] = IDEAS.base - IDEAS.period[3];
    // re-centre with the full stop included
    { const P = IDEAS.period, inkL = IDEAS.x0 + IDEAS.M.left, inkR = P[0] + P[2], dx = CX - (inkL + inkR) / 2; IDEAS.x0 += dx; P[0] += dx; }
    // bar 2: MESSAGES. fills the measure between the 96 px margins
    const m = measureWord('MESSAGES', 900, 100, -0.045), P = periodBox(100, 900);
    F2 = Math.floor(100 * 1728 / (m.right - m.left + m.width - m.right + P.lsb + P.s));
    const capB = measureWord('BECOME', 900, F2, -0.045).cap, lead = F2 * 0.9;
    const b1 = CY + (capB + lead) / 2 - lead;
    L2a = makeLine('BECOME', 900, F2, -0.045, 96, b1, 'left', false);
    L2b = makeLine('MESSAGES', 900, F2, -0.045, 96, b1 + lead, 'left', true);
    // bar 6
    const F6 = 296, lead6 = F6 * 0.98, cap6 = measureWord('MAKE', 900, F6, -0.045).cap, b6 = CY + (cap6 + 2 * lead6) / 2 - 2 * lead6;
    L6 = [makeLine('MAKE', 900, F6, -0.045, 96, b6, 'left', false), makeLine('YOUR', 900, F6, -0.045, 96, b6 + lead6, 'left', false), makeLine('MARK', 900, F6, -0.045, 96, b6 + 2 * lead6, 'left', true)];
  }
  function draw2D(t) {
    const c = ctx; c.setTransform(SC, 0, 0, SC, 0, 0);
    if (t < 2.5) { drawSparkScene(c, t, sparkState(t), lerp(1, 2.5, expoInOut(seg(t, 2.0, 0.56))), t >= 2.0); return; }
    if (t < 3.5) {
      // beat 6: the frame is sliced into six diagonal strips that shuttle IDEAS. out and BECOME in
      const st = sparkState(t), k = lerp(1, 2.5, expoInOut(seg(t, 2.0, 0.56))), D = 1500, n = 6, span = 2200;
      const mX = lerp(W + 60, 0, expoOut(seg(t, 3.0, 0.46)));
      for (let i = 0; i < n; i++) {
        const o0 = -span / 2 + span * i / n, o1 = o0 + span / n, sg = i % 2 ? 1 : -1;
        const e = expoInOut(seg(t, 2.52 + 0.035 * i, 0.44)), off = sg * D * e;
        c.save(); c.beginPath(); pathPoly(c, bandPts(o0, o1)); c.clip();
        if (e < 1) { c.save(); c.translate(DIR[0] * off, DIR[1] * off); drawSparkScene(c, t, st, k, true); c.restore(); }
        if (e > 0) { c.save(); c.translate(DIR[0] * (off - sg * D), DIR[1] * (off - sg * D)); scene2B(c, t, { messagesX: t >= 3.0 ? mX : null }); c.restore(); }
        c.restore();
      }
      return;
    }
    if (t < 4.0) { compressScene(c, t); return; }
    if (t < 4.5) { massesScene(c, t); overlay3D(c, t, null); return; }
    if (t < 12.0) { signatureScene(c, t); return; }
    if (t < 14.0) { logoScene(c, t); return; }
    loopScene(c, t);
  }

  function seek(t) {
    t = Math.min(DUR, Math.max(0, t));
    globalT = t;
    const use3D = t >= 4.5 && t < 10.5;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W * SC, H * SC);
    if (use3D) {
      cvg.style.visibility = 'visible';
      const Wd = world3D(t);
      setCamera(Wd.beta, Wd.alpha, Wd.zoom, Wd.tx, Wd.ty); setDepth(Wd.depth);
      placeBlocks(Wd.list, Wd.depth);
      renderer.render(scene, cam);
      ctx.setTransform(SC, 0, 0, SC, 0, 0);
      overlay3D(ctx, t, Wd);
    } else {
      cvg.style.visibility = 'hidden';
      draw2D(t);
    }
    drawGrain(t);
    return t;
  }

  initGL();
  layout();
  return { seek, DUR };
}
