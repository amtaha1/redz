/* THE REDZ COMMUNICATION — "MAKE YOUR MARK."  15-second motion identity, drawn as SVG under a fine grain.
   Every frame is a pure function of time: seek(t) rebuilds the SVG for t seconds.
   No CSS animation, no timers inside the film, no accumulated state, no unseeded randomness. */
'use strict';
(function () {
  const GLY = window.__GLYPHS;
  const W = 1920, H = 1080, CX = 960, CY = 540, DUR = 15;
  const RED = '#C60000', BLACK = '#141414', WHITE = '#E9E7E2';
  const D2R = Math.PI / 180;

  /* ---------------- easing: exponential curves and a critically damped spring ---------------- */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (t, t0, d) => clamp((t - t0) / d);
  const E10 = Math.pow(2, -10);
  const expoOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (1 - Math.pow(2, -10 * x)) / (1 - E10));
  const expoIn = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (Math.pow(2, 10 * x - 10) - E10) / (1 - E10));
  const expoInOut = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? expoIn(2 * x) / 2 : 0.5 + expoOut(2 * x - 1) / 2);
  const spring = (x, w = 9) => { if (x <= 0) return 0; if (x >= 1) return 1; const f = (u) => 1 - (1 + w * u) * Math.exp(-w * u); return f(x) / f(1); };
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

  /* ---------------- SVG output ---------------- */
  const fx = (v) => Math.round(v * 100) / 100;
  let S, DEFS, NID;
  const push = (s) => S.push(s);
  const ptsD = (p) => { let d = 'M' + fx(p[0][0]) + ' ' + fx(p[0][1]); for (let i = 1; i < p.length; i++) d += 'L' + fx(p[i][0]) + ' ' + fx(p[i][1]); return d + 'Z'; };
  const rectD = (x, y, w, h) => ptsD([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const rect = (x, y, w, h, fill, extra = '') => push(`<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" fill="${fill}"${extra}/>`);
  const poly = (p, fill, extra = '') => push(`<path d="${ptsD(p)}" fill="${fill}"${extra}/>`);
  const clipOpen = (d) => { const id = 'k' + NID++; DEFS.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); push(`<g clip-path="url(#${id})">`); };
  const gOpen = (tf) => push(`<g transform="${tf}">`);
  const gClose = () => push('</g>');
  const tr = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
  const zoomPts = (p, z, ox = CX, oy = CY) => p.map(([x, y]) => [ox + (x - ox) * z, oy + (y - oy) * z]);
  const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const FRAME_D = rectD(0, 0, W, H);
  const SEAM = (c) => ` stroke="${c}" stroke-width="0.7" stroke-linejoin="round"`;

  /* ---------------- colour ---------------- */
  const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const l2s = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  const toHex = (rgb) => '#' + rgb.map((v) => { v = Math.round(clamp(v, 0, 255)); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  const RGB = { [RED]: hexRGB(RED), [BLACK]: hexRGB(BLACK), [WHITE]: hexRGB(WHITE) };
  const LIN = {}; for (const k in RGB) LIN[k] = RGB[k].map((v) => s2l(v / 255));
  // one directional light, upper left, low: it throws long shadows along the R's own diagonal
  const ELEV = 22 * D2R, AMB = 0.68, DIF = (1 - AMB) / Math.sin(ELEV), SHEEN = 0.055;
  // shaded value of a palette colour; b = 1 is a top face, which stays exactly on palette
  const shadeRGB = (base, b) => LIN[base].map((c) => 255 * l2s(clamp(c * b + SHEEN * Math.max(0, b - 1))));
  const faceColor = (base, b, d) => { const a = RGB[base], s = shadeRGB(base, b); return toHex(a.map((v, i) => lerp(v, s[i], d))); };

  /* ---------------- the REDZ geometry: the supplied vector paths, untouched ---------------- */
  const _l = Math.hypot(33.204, 50.496);
  const DIR = [33.204 / _l, 50.496 / _l];           // the R's leg: 56.67° below horizontal (screen)
  const NRM = [DIR[1], -DIR[0]];                    // across it
  const polyD = (s) => 'M' + s.trim().split(/\s+/).join('L') + 'Z';
  const LOGO = {
    R: { d: 'M552.246,424.459v-6.193h56.921v6.193H552.246z M519.042,508.301h65.354l-33.204-50.496h7.601l33.204,50.496h44.577v-49.543h-22.663v-6.193h22.663V390.16H519.042V508.301z', box: [519.042, 390.16, 117.532, 118.141] },
    E: { d: polyD('643.426,508.301 760.958,508.301 760.958,473.049 675.576,473.049 675.576,466.856 741.984,466.856 741.984,431.604 675.576,431.604 675.576,425.411 760.958,425.411 760.958,390.16 643.426,390.16'), box: [643.426, 390.16, 117.532, 118.141] },
    D: { d: 'M572.538,607.863v-68.598h6.852v68.598H572.538z M519.042,632.635h85.382l32.15-29.059v-60.023l-32.15-29.059h-85.382V632.635z', box: [519.042, 514.494, 117.532, 118.141] },
    Z: { d: polyD('643.426,632.635 760.958,632.635 760.958,580.948 670.832,610.96 670.832,604.484 760.958,574.472 760.958,514.494 643.426,514.494 643.426,566.18 732.497,536.169 732.497,542.644 643.426,572.656'), box: [643.426, 514.494, 117.532, 118.141] },
    THE: { d: 'M568.936,376.982v-17.991h15.265v3.271h-10.358v4.089h8.45 v3.271h-8.45v4.089h10.358v3.271H568.936z M543.442,376.982v-17.991h4.907v7.36h7.633v-7.36h4.907v17.991h-4.907v-7.36h-7.633v7.36 H543.442z M519.582,358.991h16.628v3.271h-5.861v14.72h-4.907v-14.72h-5.86V358.991z' },
    COMM: { d: 'M755.331,664.598v-4.927h4.928v4.927H755.331z M724.887,664.598v-18.068h7.229l3.613,11.717l3.614-11.717h7.228v18.068h-4.927v-11.498l-3.998,11.498h-3.833l-3.997-11.498 v11.498H724.887z M695.474,664.598v-18.068h7.226l3.613,11.717l3.616-11.717h7.226v18.068h-4.928v-11.498l-3.998,11.498h-3.833 l-3.995-11.498v11.498H695.474z M682.812,655.564c0-3.1-2.021-5.612-4.517-5.612s-4.517,2.512-4.517,5.612s2.022,5.612,4.517,5.612 S682.812,658.664,682.812,655.564z M687.74,655.564c0-5.216-4.226-9.444-9.444-9.444c-5.216,0-9.445,4.228-9.445,9.444 s4.229,9.444,9.445,9.444C683.514,665.008,687.74,660.78,687.74,655.564z M661.119,651.712c-1.816-4.07-6.234-6.314-10.594-5.384 c-4.357,0.929-7.474,4.779-7.474,9.236c0,4.457,3.117,8.307,7.474,9.236c4.36,0.93,8.778-1.314,10.594-5.384v-1.554h-4.503 c-0.872,2.416-2.986,3.744-5.067,3.189c-2.082-0.553-3.57-2.84-3.57-5.487c0-2.646,1.488-4.933,3.57-5.487 c2.081-0.556,4.195,0.773,5.067,3.189h4.503V651.712z' },
  };
  // each letter's cuts, as they slot into its solid block; edge cuts run 2 units past the edge
  const CUTS = {
    R: [
      { p: [[551.192, 457.805], [558.793, 457.805], [593.312, 510.301], [585.711, 510.301]], o: [588.854, 510.301], a: [-DIR[0], -DIR[1]] },
      { p: [[552.246, 418.266], [609.167, 418.266], [609.167, 424.459], [552.246, 424.459]], o: [552.246, 421], a: [1, 0] },
      { p: [[613.911, 452.565], [638.574, 452.565], [638.574, 458.758], [613.911, 458.758]], o: [638.574, 455], a: [-1, 0] },
    ],
    E: [{ p: [[762.958, 425.411], [675.576, 425.411], [675.576, 431.604], [741.984, 431.604], [741.984, 466.856], [675.576, 466.856], [675.576, 473.049], [762.958, 473.049]], o: [762.958, 449], a: [-1, 0] }],
    D: [
      { p: [[602.211, 512.494], [638.574, 512.494], [638.574, 545.361]], o: [638.574, 512.494], a: [-0.6705, 0.7418] },
      { p: [[602.211, 634.635], [638.574, 634.635], [638.574, 601.768]], o: [638.574, 634.635], a: [-0.6705, -0.7418] },
      { p: [[572.538, 539.265], [579.39, 539.265], [579.39, 607.863], [572.538, 607.863]], o: [575.964, 539.265], a: [0, 1] },
    ],
    Z: [
      { p: [[762.958, 573.806], [670.832, 604.484], [670.832, 610.96], [762.958, 580.282]], o: [762.958, 577.044], a: [-0.9488, 0.3159] },
      { p: [[641.426, 566.854], [732.497, 536.169], [732.497, 542.644], [641.426, 573.33]], o: [641.426, 570.092], a: [0.9476, -0.3193] },
    ],
  };
  for (const k in CUTS) for (const c of CUTS[k]) c.len = Math.max(...c.p.map(([x, y]) => (x - c.o[0]) * c.a[0] + (y - c.o[1]) * c.a[1])) + 0.5;
  // the logo's block area (241.916 × 242.475) becomes the 480 px square of the opening
  const LS = 480 / 242.475, LCX = 519.042 + 241.916 / 2, LCY = 390.16 + 242.475 / 2;
  const lx = (x) => CX + (x - LCX) * LS, ly = (y) => CY + (y - LCY) * LS;
  const QKEY = ['R', 'E', 'D', 'Z'];
  const LB = {}; for (const k of QKEY) { const b = LOGO[k].box; LB[k] = [lx(b[0]), ly(b[1]), b[2] * LS, b[3] * LS]; }
  const LOGO_TF = `matrix(${fx(LS * 1e3) / 1e3} 0 0 ${fx(LS * 1e3) / 1e3} ${fx(CX - LCX * LS)} ${fx(CY - LCY * LS)})`;

  /* ---------------- module grid: 120 px cells, gaps at the logo's slit ratio ---------------- */
  const CELL = 120, GAP = 6.6, MOD = CELL - GAP, IN = GAP / 2;
  const cellRect = (x, y) => [x + IN, y + IN, MOD, MOD];
  const MASS_L = [], MASS_R = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) MASS_L.push([360 + c * CELL, 420 + r * CELL]);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) MASS_R.push([1080 + c * CELL, 420 + r * CELL]);
  const CENTER_MOD = cellRect(900, 480);
  const BEAM = [720 - IN, 480 + IN, 1080 + IN - (720 - IN), MOD];   // spans the gap, touching both masses
  const GX = 420, GY = 240, gx = (c) => GX + c * CELL, gy = (r) => GY + r * CELL;
  const QUAD = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if (r !== 2 && c !== 4) QUAD.push({ c, r, q: (r < 2 ? 0 : 2) + (c < 4 ? 0 : 1) });
  const massToGrid = (m, west) => [m[0] + (west ? 60 : -60), m[1] === 420 ? 360 : 600];
  const MOVERS = [...MASS_L.map((m) => ({ from: m, to: massToGrid(m, true) })), ...MASS_R.map((m) => ({ from: m, to: massToGrid(m, false) }))];
  const RISERS = QUAD.filter((q) => !MOVERS.some((m) => m.to[0] === gx(q.c) && m.to[1] === gy(q.r)));
  const RINGS = [[[3, 2], [5, 2], [4, 1], [4, 3]], [[2, 2], [6, 2], [4, 0], [4, 4]], [[1, 2], [7, 2]], [[0, 2], [8, 2]]];
  const RING_T = [7.0, 7.125, 7.5, 7.625];
  // back quadrants step up towards the far corner; front quadrants stay low so the channel reads
  const landH = (c, r) => (r < 2 ? 118 + 17 * c + 38 * (1 - r) + ((c * 7 + r * 5) % 3) * 12 : 38 + 6 * c + 12 * ((c + r) % 2) + 8 * (r - 3));

  /* ---------------- typography: Geist 500 / 700 / 900 as outlines ---------------- */
  const gid = (w, ch) => 'g' + w + (ch === '.' ? 'dot' : ch);
  const memo = {};
  function measure(word, w, F, track) {
    const key = word + '|' + w + '|' + F + '|' + track; if (memo[key]) return memo[key];
    const G = GLY[w], s = F / G.upm, chars = []; let pen = 0;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i], g = G.g[ch];
      chars.push({ ch, pen, l: g.b ? pen + g.b[0] * s : pen, r: g.b ? pen + g.b[2] * s : pen, ink: !!g.b, b: g.b });
      pen += g.adv * s + track * F + (i < word.length - 1 ? (G.k[ch + word[i + 1]] || 0) * s : 0);
    }
    const ink = chars.filter((c) => c.ink);
    return (memo[key] = { chars, width: pen, left: ink[0].l, right: ink[ink.length - 1].r, cap: G.cap * s, s });
  }
  // a line of type; a final full stop becomes the spark, a small square on the baseline
  function makeLine(word, w, F, track, x, base, align) {
    const M = measure(word, w, F, track);
    let x0 = x - M.left;
    if (align === 'right') x0 = x - M.right;
    if (align === 'center') x0 = x - (M.left + M.right) / 2;
    const L = { word, w, F, track, M, x0, base };
    if (word.endsWith('.')) {
      const c = M.chars[M.chars.length - 1], q = 0.19 * F, cx = c.pen + (c.b[0] + c.b[2]) / 2 * M.s;
      L.sq = [cx - q / 2, -q, q];                        // relative to (x0, base)
    }
    return L;
  }
  const lineInk = (L) => [L.x0 + L.M.left, L.x0 + L.M.right];
  const wordBox = (L) => {
    const cs = L.M.chars.filter((c, i) => c.ink && !(L.sq && i === L.M.chars.length - 1)), s = L.M.s;
    let top = Infinity, bot = -Infinity;
    for (const c of cs) { top = Math.min(top, L.base - c.b[3] * s); bot = Math.max(bot, L.base - c.b[1] * s); }
    const x0 = L.x0 + cs[0].l, x1 = L.x0 + cs[cs.length - 1].r;
    return [x0, top, x1 - x0, bot - top];
  };
  // draws the glyphs of a line; sq: colour of the full stop (null = leave it out)
  function drawLine(L, color, sq, dx = 0, dy = 0) {
    const s = fx(L.M.s * 1e4) / 1e4;
    let out = `<g fill="${color}">`;
    L.M.chars.forEach((c, i) => {
      if (!c.ink) return;
      if (L.sq && i === L.M.chars.length - 1) return;
      out += `<use href="#${gid(L.w, c.ch)}" transform="matrix(${s} 0 0 ${-s} ${fx(L.x0 + c.pen + dx)} ${fx(L.base + dy)})"/>`;
    });
    push(out + '</g>');
    if (L.sq && sq) rect(L.x0 + L.sq[0] + dx, L.base + L.sq[1] + dy, L.sq[2], L.sq[2], sq);
  }
  function glyphUse(L, i, color, dx = 0) {
    const c = L.M.chars[i], s = fx(L.M.s * 1e4) / 1e4;
    push(`<use href="#${gid(L.w, c.ch)}" fill="${color}" transform="matrix(${s} 0 0 ${-s} ${fx(L.x0 + c.pen + dx)} ${fx(L.base)})"/>`);
  }

  /* ---------------- bands along the cut ---------------- */
  function bandPts(o0, o1, cx = CX, cy = CY, L = 4000) {
    const p = (o, s) => [cx + NRM[0] * o + DIR[0] * s, cy + NRM[1] * o + DIR[1] * s];
    return [p(o0, -L), p(o1, -L), p(o1, L), p(o0, L)];
  }

  /* ============================== BARS 1–2: the spark, the message ============================== */
  let IDEAS, L2a, L2b, L6, SLOT_TL = {}, SLOT_BR = {};
  function sparkState(t) {
    const blade = expoOut(seg(t, 0.06, 0.34));
    const open = spring(seg(t, 0.5, 0.46), 8);
    const push_ = expoInOut(seg(t, 0.92, 0.8));
    return { blade, g: 26 + 88 * open + 112 * push_, sh: 22 * open * (1 - push_), Z: lerp(1, 4.6, push_) };
  }
  function sparkPieces(st) {
    // the square minus the 26 px slit; the halves keep their outer edges until the slit opens wider
    const h = 240, k = DIR[0] / DIR[1], dx = 13 / NRM[0];
    const T = [CX - h * k, CY - h], B = [CX + h * k, CY + h], o = (st.g - 26) / 2;
    let A = [[CX - h, CY - h], [T[0] - dx, T[1]], [B[0] - dx, B[1]], [CX - h, CY + h]];
    let Bp = [[T[0] + dx, T[1]], [CX + h, CY - h], [CX + h, CY + h], [B[0] + dx, B[1]]];
    A = tr(A, -NRM[0] * o - DIR[0] * st.sh, -NRM[1] * o - DIR[1] * st.sh);
    Bp = tr(Bp, NRM[0] * o + DIR[0] * st.sh, NRM[1] * o + DIR[1] * st.sh);
    A = zoomPts(A, st.Z); Bp = zoomPts(Bp, st.Z);
    return { A, B: Bp, gapQ: [A[1], Bp[0], Bp[3], A[2]] };
  }
  function drawSparkScene(t, st, k, mask) {
    rect(-3000, -3000, W + 6000, H + 6000, WHITE);
    const drift = 44 * (1 - expoOut(seg(t, 0.95, 1.1)));
    const pIn = expoOut(seg(t, 1.5, 0.24));
    const tf = `matrix(${fx(k * 1e4) / 1e4} 0 0 ${fx(k * 1e4) / 1e4} ${fx(CX - k * CX + k * drift)} ${fx(CY - k * CY)})`;
    const type = (col, per) => {
      drawLine(IDEAS, col, null);
      if (pIn > 0) { const off = (1 - pIn) * 170, q = IDEAS.sq; rect(IDEAS.x0 + q[0] - DIR[0] * off, IDEAS.base + q[1] - DIR[1] * off, q[2], q[2], per); }
    };
    if (st.blade < 1 && st.g <= 26.001 && st.Z === 1) {
      // beat 1: the blade cuts the slit; what lies under the square shows behind it as it travels
      rect(CX - 240, CY - 240, 480, 480, RED);
      if (st.blade > 0) {
        const P0 = sparkPieces(st), h = 240, T = [CX - h * DIR[0] / DIR[1], CY - h], L = 480 / DIR[1] + 90;
        const s0 = [T[0] - DIR[0] * 40, T[1] - DIR[1] * 40], e = [s0[0] + DIR[0] * L * st.blade, s0[1] + DIR[1] * L * st.blade];
        clipOpen(ptsD(P0.gapQ));
        clipOpen(ptsD([[s0[0] - NRM[0] * 60, s0[1] - NRM[1] * 60], [s0[0] + NRM[0] * 60, s0[1] + NRM[1] * 60], [e[0] + NRM[0] * 60, e[1] + NRM[1] * 60], [e[0] - NRM[0] * 60, e[1] - NRM[1] * 60]]));
        rect(CX - 300, CY - 300, 600, 600, WHITE); gOpen(tf); type(BLACK, RED); gClose();
        gClose(); gClose();
      }
      return;
    }
    const P = sparkPieces(st);
    poly(P.A, RED); poly(P.B, RED);
    clipOpen(ptsD(P.gapQ)); gOpen(tf); type(BLACK, RED); gClose(); gClose();
    if (mask) { clipOpen(ptsD(P.A) + ptsD(P.B)); gOpen(tf); type(WHITE, WHITE); gClose(); gClose(); }
  }
  // bar 2: BECOME / MESSAGES.
  function scene2B(t, mX) {
    rect(-3000, -3000, W + 6000, H + 6000, WHITE);
    drawLine(L2a, BLACK, null);
    if (mX != null) drawLine(L2b, BLACK, RED, mX);
  }
  const letterRect = (L, i) => { const c = L.M.chars[i]; return [L.x0 + c.l, L.base - L.M.cap, c.r - c.l, L.M.cap]; };
  // beat 8 + bar 3 (flat): the letters fill, become modules; the full stop becomes the red module, then the beam
  function modulesScene(t) {
    rect(-10, -10, W + 20, H + 20, WHITE);
    // letters fold into their masses two by two (B E | C O | M E), in reading order; each moving block keeps
    // an off-white keyline the width of the logo's slits, so blocks pass over each other and never merge
    const KEY = ` stroke="${WHITE}" stroke-width="${2 * GAP - 0.7}" stroke-linejoin="miter"`;
    for (const [L, mass, i0, cols] of [[L2a, MASS_L, 0, 3], [L2b, MASS_R, 6, 4]]) {
      const n = mass.length;
      for (let i = 0; i < n; i++) {
        const k = i0 + i, f = expoOut(seg(t, 3.5 + 0.012 * k, 0.14)), m = spring(seg(t, 3.56 + 0.017 * k, 0.3), 9);
        const ink = letterRect(L, i), tm = mass[(i % 2) * cols + (i >> 1)], tg = cellRect(tm[0], tm[1]);
        if (m <= 0) {
          glyphUse(L, i, BLACK);
          if (f > 0) { const cx = ink[0] + ink[2] / 2, cy = ink[1] + ink[3] / 2; rect(lerp(cx, ink[0], f), lerp(cy, ink[1], f), ink[2] * f, ink[3] * f, BLACK); }
        } else {
          const r = [lerp(ink[0], tg[0], m), lerp(ink[1], tg[1], m), lerp(ink[2], tg[2], m), lerp(ink[3], tg[3], m)];
          rect(r[0], r[1], r[2], r[3], 'none', KEY); rect(r[0], r[1], r[2], r[3], BLACK, SEAM(BLACK));
        }
      }
    }
    const pm = spring(seg(t, 3.66, 0.4), 9), q = L2b.sq;
    const r0 = [lerp(L2b.x0 + q[0], CENTER_MOD[0], pm), lerp(L2b.base + q[1], CENTER_MOD[1], pm), lerp(q[2], MOD, pm), lerp(q[2], MOD, pm)];
    const u = expoOut(seg(t, 4.06, 0.34));
    const x0 = lerp(r0[0], BEAM[0], u), x1 = lerp(r0[0] + r0[2], BEAM[0] + BEAM[2], u);
    rect(x0, r0[1], x1 - x0, r0[3], RED, SEAM(RED));
  }

  /* ============================== BARS 3–5: three dimensions, drawn as SVG ============================== */
  const LW = [-DIR[0] * Math.cos(ELEV), DIR[1] * Math.cos(ELEV), Math.sin(ELEV)];   // world, towards the light
  function makeCam(beta, alpha, zoom, tx, ty) {
    const b = beta * D2R, a = alpha * D2R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return { r: [ca, sa, 0], u: [-cb * sa, cb * ca, sb], k: [sb * sa, -sb * ca, cb], z: zoom, tx, ty };
  }
  const proj = (cam, X, Y, Z) => { const x = X - cam.tx, y = Y - cam.ty; return [CX + cam.z * (cam.r[0] * x + cam.r[1] * y), CY - cam.z * (cam.u[0] * x + cam.u[1] * y + cam.u[2] * Z)]; };
  const projF = (cam, x, y, z) => proj(cam, x - CX, CY - y, z || 0);      // flat-screen point at height z
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // a chamfered box: 26 planar faces (main faces inset by the bevel, 12 bevel strips, 8 corner facets)
  function boxGeom(B) {
    const c = B.c, a = (B.X1 - B.X0) / 2, b = (B.Y1 - B.Y0) / 2, e = (B.Z1 - B.Z0) / 2, ox = (B.X0 + B.X1) / 2, oy = (B.Y0 + B.Y1) / 2, oz = (B.Z0 + B.Z1) / 2;
    const V = (sx, sy, sz, k) => (k === 0 ? [sx * a, sy * (b - c), sz * (e - c)] : k === 1 ? [sx * (a - c), sy * b, sz * (e - c)] : [sx * (a - c), sy * (b - c), sz * e]);
    const F = [], q2 = Math.SQRT1_2, q3 = 1 / Math.sqrt(3), S2 = [-1, 1];
    for (const s of S2) {
      F.push({ p: [V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0), V(s, -1, 1, 0)], n: [s, 0, 0], main: 'x' });
      F.push({ p: [V(-1, s, -1, 1), V(1, s, -1, 1), V(1, s, 1, 1), V(-1, s, 1, 1)], n: [0, s, 0], main: 'y' });
      F.push({ p: [V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2)], n: [0, 0, s], main: 'z' });
    }
    for (const s1 of S2) for (const s2 of S2) {
      F.push({ p: [V(s1, s2, -1, 0), V(s1, s2, 1, 0), V(s1, s2, 1, 1), V(s1, s2, -1, 1)], n: [s1 * q2, s2 * q2, 0] });
      F.push({ p: [V(s1, -1, s2, 0), V(s1, 1, s2, 0), V(s1, 1, s2, 2), V(s1, -1, s2, 2)], n: [s1 * q2, 0, s2 * q2] });
      F.push({ p: [V(-1, s1, s2, 1), V(1, s1, s2, 1), V(1, s1, s2, 2), V(-1, s1, s2, 2)], n: [0, s1 * q2, s2 * q2] });
    }
    for (const sx of S2) for (const sy of S2) for (const sz of S2) F.push({ p: [V(sx, sy, sz, 0), V(sx, sy, sz, 1), V(sx, sy, sz, 2)], n: [sx * q3, sy * q3, sz * q3] });
    let corners = [];
    for (const sx of S2) for (const sy of S2) for (const sz of S2) corners.push([sx * a, sy * b, sz * e]);
    let place;
    if (B.roll) {   // rolling east about the bottom east edge
      const ca = Math.cos(B.roll), sa = Math.sin(B.roll), px = a, pz = -e;            // pivot in local coords
      const rot = (v) => [v[0] * ca + v[2] * sa, v[1], -v[0] * sa + v[2] * ca];
      place = (v) => { const r = rot([v[0] - px, v[1], v[2] - pz]); return [ox + px + r[0], oy + r[1], oz + pz + r[2]]; };
      for (const f of F) f.n = rot(f.n);
    } else place = (v) => [ox + v[0], oy + v[1], oz + v[2]];
    for (const f of F) f.p = f.p.map(place);
    corners = corners.map(place);
    B.faces = F; B.corners = corners;
    B.min = [0, 1, 2].map((i) => Math.min(...corners.map((p) => p[i])));
    B.max = [0, 1, 2].map((i) => Math.max(...corners.map((p) => p[i])));
  }
  function hull2(P) {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  // convex polygon ∩ axis-aligned rectangle
  function clipRect(P, x0, x1, y0, y1) {
    const edge = (P, inside, cut) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = inside(a), ib = inside(b); if (ia) out.push(a); if (ia !== ib) out.push(cut(a, b)); } return out; };
    const cx = (v) => (a, b) => { const u = (v - a[0]) / (b[0] - a[0]); return [v, a[1] + (b[1] - a[1]) * u]; };
    const cy = (v) => (a, b) => { const u = (v - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * u, v]; };
    P = edge(P, (p) => p[0] >= x0, cx(x0)); if (P.length < 3) return null;
    P = edge(P, (p) => p[0] <= x1, cx(x1)); if (P.length < 3) return null;
    P = edge(P, (p) => p[1] >= y0, cy(y0)); if (P.length < 3) return null;
    P = edge(P, (p) => p[1] <= y1, cy(y1)); if (P.length < 3) return null;
    return P;
  }
  const kx = -LW[0] / LW[2], ky = LW[1] / LW[2];
  const aabbCorners = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
  // shadow of a caster on the horizontal plane z = h, inside rect [x0,x1]×[y0,y1]
  function castZ(C, h, x0, x1, y0, y1) {
    if (C.max[2] <= h + 0.3) return null;
    const zr = C.max[2] - h;
    if (C.min[0] > x1 || C.max[0] + zr * kx < x0 || C.max[1] < y0 || C.min[1] - zr * ky > y1) return null;
    const pts = (h <= 0.01 && C.roll ? C.corners : aabbCorners(C.min[0], C.max[0], C.min[1], C.max[1], Math.max(C.min[2], h), C.max[2]))
      .map((p) => [p[0] + (p[2] - h) * kx, p[1] - (p[2] - h) * ky]);
    const hl = hull2(pts);
    return x0 === -Infinity ? hl : clipRect(hl, x0, x1, y0, y1);
  }
  // shadow of a caster on the west face of a receiver (plane X = xw), inside [y0,y1]×[z0,z1]
  function castX(C, xw, y0, y1, z0, z1) {
    if (C.min[0] >= xw - 0.3) return null;
    const tmax = (xw - C.min[0]) / -LW[0];
    if (C.max[1] < y0 || C.min[1] - tmax * LW[1] > y1 || C.max[2] < z0 || C.min[2] - tmax * LW[2] > z1) return null;
    const pts = aabbCorners(C.min[0], Math.min(C.max[0], xw), C.min[1], C.max[1], C.min[2], C.max[2]).map((p) => { const t = (p[0] - xw) / LW[0]; return [p[1] - t * LW[1], p[2] - t * LW[2]]; });
    return clipRect(hull2(pts), y0, y1, z0, z1);
  }
  // painter's order from separating axes: exact for disjoint boxes
  function sortBoxes(BX, cam) {
    const n = BX.length, after = BX.map(() => []), indeg = new Array(n).fill(0);
    const sb = BX.map((B) => { const P = B.corners.map((p) => proj(cam, p[0], p[1], p[2])); return [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))]; });
    BX.forEach((B, i) => { B.depth = dot3(cam.k, [(B.min[0] + B.max[0]) / 2, (B.min[1] + B.max[1]) / 2, (B.min[2] + B.max[2]) / 2]); B.sbb = sb[i]; });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = sb[i], b = sb[j];
      if (a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]) continue;
      const A = BX[i], B = BX[j];
      for (const ax of [2, 0, 1]) {
        const v = cam.k[ax]; if (Math.abs(v) < 1e-7) continue;
        let first = -1;
        if (A.max[ax] <= B.min[ax] + 1e-4) first = v > 0 ? i : j;
        else if (B.max[ax] <= A.min[ax] + 1e-4) first = v > 0 ? j : i;
        if (first < 0) continue;
        const second = first === i ? j : i; after[first].push(second); indeg[second]++; break;
      }
    }
    const order = [], ready = [];
    for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
    const byDepth = (p, q) => BX[p].depth - BX[q].depth || p - q;
    const done = new Array(n).fill(false);
    while (order.length < n) {
      if (!ready.length) { const rest = []; for (let i = 0; i < n; i++) if (!done[i]) rest.push(i); rest.sort(byDepth); ready.push(rest[0]); indeg[rest[0]] = 0; }
      ready.sort(byDepth);
      const i = ready.shift(); if (done[i]) continue; done[i] = true; order.push(BX[i]);
      for (const j of after[i]) if (!done[j] && --indeg[j] === 0) ready.push(j);
    }
    return order;
  }
  function render3D(Wd) {
    const cam = makeCam(Wd.beta, Wd.alpha, Wd.zoom, Wd.tx, Wd.ty), d = Wd.depth;
    rect(-10, -10, W + 20, H + 20, WHITE);
    const BX = Wd.list.map((b) => {
      const h = Math.max(0.6, b.h), X0 = b.x - CX, Y1 = CY - b.y;
      const B = { X0, X1: X0 + b.w, Y0: Y1 - b.d, Y1, Z0: b.z0 || 0, Z1: (b.z0 || 0) + h, base: b.red ? RED : BLACK, roll: b.roll || 0 };
      B.c = Math.min(2.6, h * 0.45, b.w * 0.2, b.d * 0.2);
      boxGeom(B); return B;
    });
    const lit = d > 0.002;
    if (lit) {
      // shadows on the floor, united into one shape
      let sd = '';
      for (const C of BX) { const hl = castZ(C, 0, -Infinity, Infinity, -Infinity, Infinity); if (hl && hl.length > 2) sd += ptsD(hl.map((p) => proj(cam, p[0], p[1], 0))); }
      if (sd) push(`<path d="${sd}" fill="${faceColor(WHITE, AMB, d)}"/>`);
      // contact occlusion
      const o = proj(cam, 0, 0, 0), ex = proj(cam, 1, 0, 0), ey = proj(cam, 0, -1, 0);
      const ux = [ex[0] - o[0], ex[1] - o[1]], uy = [ey[0] - o[0], ey[1] - o[1]];
      let ao = '';
      for (const B of BX) {
        if (B.min[2] > 0.5 || B.Z1 - B.Z0 < 1) continue;
        const w = B.max[0] - B.min[0], dd = B.max[1] - B.min[1], mw = w * 2, md = dd * 2, X = B.min[0] - w / 2, Y = B.max[1] + dd / 2;
        const p = proj(cam, X, Y, 0);
        ao += `<use href="#ao" opacity="${fx(0.5 * clamp((B.Z1 - B.Z0) / 70) * d)}" transform="matrix(${fx(ux[0] * mw)} ${fx(ux[1] * mw)} ${fx(uy[0] * md)} ${fx(uy[1] * md)} ${fx(p[0])} ${fx(p[1])})"/>`;
      }
      push(ao);
    }
    const order = sortBoxes(BX, cam);
    for (const B of order) {
      let out = '';
      const vis = [];
      for (const f of B.faces) {
        if (dot3(f.n, cam.k) <= 1e-6) continue;
        const b = AMB + DIF * Math.max(0, dot3(f.n, LW));
        const col = faceColor(B.base, b, d);
        const P = f.p.map((p) => proj(cam, p[0], p[1], p[2]));
        vis.push(...P);
        out += `<path d="${ptsD(P)}" fill="${col}" stroke="${col}" stroke-width="0.7" stroke-linejoin="round"/>`;
      }
      push(out);
      if (!lit || B.roll) continue;
      // shadows cast on this block: its top, and its lit west face
      let sd = '';
      const h = B.Z1;
      for (const C of BX) {
        if (C === B) continue;
        const top = castZ(C, h, B.X0, B.X1, B.Y0, B.Y1);
        if (top) sd += ptsD(top.map((p) => proj(cam, p[0], p[1], h)));
        if (cam.k[0] < -1e-6) { const wf = castX(C, B.X0, B.Y0, B.Y1, B.Z0, B.Z1); if (wf) sd += ptsD(wf.map((p) => proj(cam, B.X0, p[0], p[1]))); }
      }
      if (sd) { clipOpen(ptsD(hull2(vis))); push(`<path d="${sd}" fill="${faceColor(B.base, AMB, d)}"/>`); gClose(); }
    }
    return cam;
  }

  /* ---- the 3D timeline ---- */
  function world3D(t) {
    const list = [];
    let beta, alpha, zoom, tx = 0, ty = 0, depth;
    if (t < 6) {
      // BAR 3 — the two masses rise; the beam rises with them, wedged between, at the top
      const hm = 150 * expoInOut(seg(t, 4.62, 0.72));
      for (const m of [...MASS_L, ...MASS_R]) { const r = cellRect(m[0], m[1]); list.push({ x: r[0], y: r[1], w: r[2], d: r[3], h: hm }); }
      const tb = Math.min(hm, 46);
      list.push({ x: BEAM[0], y: BEAM[1], w: BEAM[2], d: BEAM[3], h: Math.max(0.6, tb), z0: hm - tb, red: true });
      const u = expoInOut(seg(t, 4.58, 1.05)), v = expoInOut(seg(t, 4.58, 1.42));
      beta = 52 * u; alpha = -22 * v; zoom = lerp(1, 0.96, v); depth = expoInOut(seg(t, 4.6, 0.62));
      tx = lerp(0, -10, v); ty = lerp(0, 40, v);
    } else if (t < 8) {
      // BAR 4 — one idea: the beam slides down the gap and closes into one red module; the masses step into a grid
      const HG = 64;
      const hm = lerp(150, HG, expoInOut(seg(t, 6.0, 0.36)));
      MOVERS.forEach((mv, k) => {
        const sv = spring(seg(t, 6.26 + 0.012 * k, 0.3), 9), sh = spring(seg(t, 6.5 + 0.012 * k, 0.3), 9);
        const r = cellRect(lerp(mv.from[0], mv.to[0], sh), lerp(mv.from[1], mv.to[1], sv));
        list.push({ x: r[0], y: r[1], w: MOD, d: MOD, h: hm });
      });
      RISERS.forEach((q, k) => { const h = HG * expoOut(seg(t, 6.56 + 0.009 * k, 0.3)); if (h > 0.3) { const r = cellRect(gx(q.c), gy(q.r)); list.push({ x: r[0], y: r[1], w: MOD, d: MOD, h }); } });
      const bz = lerp(150 - 46, 0, expoInOut(seg(t, 6.0, 0.3))), bh = lerp(46, HG, expoInOut(seg(t, 6.22, 0.3)));
      const bu = expoInOut(seg(t, 6.26, 0.3)), bx0 = lerp(BEAM[0], CENTER_MOD[0], bu), bx1 = lerp(BEAM[0] + BEAM[2], CENTER_MOD[0] + MOD, bu);
      list.push({ x: bx0, y: BEAM[1], w: bx1 - bx0, d: MOD, h: bh, z0: bz, red: true });
      RINGS.forEach((ring, ri) => ring.forEach(([c, r], k) => { const h = HG * spring(seg(t, RING_T[ri] + 0.03 * k, 0.24), 9); if (h > 0.3) { const rr = cellRect(gx(c), gy(r)); list.push({ x: rr[0], y: rr[1], w: MOD, d: MOD, h, red: true }); } }));
      const u = expoInOut(seg(t, 6.0, 2.0));
      beta = lerp(52, 57, u); alpha = lerp(-22, -31, u); zoom = lerp(0.96, 1.04, u); depth = 1; tx = lerp(-10, 0, u); ty = lerp(40, 60, u);
    } else {
      // BAR 5 — impact: a landscape rises, one red cube rolls to the centre, the quadrants make way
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
      const sink = HG * (1 - expoInOut(seg(t, 8.0, 0.26)));
      if (sink > 0.3) {
        RINGS.forEach((ring) => ring.forEach(([c, r]) => { if (c === 0 && r === 2) return; const rr = cellRect(gx(c), gy(r)); list.push({ x: rr[0], y: rr[1], w: MOD, d: MOD, h: sink, red: true }); }));
        list.push({ x: CENTER_MOD[0], y: CENTER_MOD[1], w: MOD, d: MOD, h: sink, red: true });
      }
      const grow = expoInOut(seg(t, 8.04, 0.4)), x0 = lerp(gx(0) + IN, gx(0) + IN + 26.4, expoInOut(seg(t, 8.28, 0.2)));
      let k = 0, a = 0;
      for (let i = 0; i < 4; i++) { const s = seg(t, 8.5 + 0.25 * i, 0.21); if (s >= 1) k = i + 1; else if (s > 0) { a = expoInOut(s) * Math.PI / 2; k = i; break; } }
      const cube = { x: x0 + MOD * k, y: CENTER_MOD[1], w: MOD, d: MOD, h: lerp(lerp(HG, MOD, grow), 0.6, flat), red: true };
      if (a > 0) cube.roll = a;
      list.push(cube);
      const u = expoInOut(seg(t, 8.0, 1.9));
      beta = lerp(57, 61, u); alpha = lerp(-31, -40, u); zoom = lerp(1.04, 0.86, u); tx = lerp(0, 10, u); ty = lerp(60, 96, u); depth = 1;
      if (t > 10) { beta = lerp(beta, 0, flat); alpha = lerp(alpha, 0, flat); zoom = lerp(zoom, 1, flat); tx = lerp(tx, 0, flat); ty = lerp(ty, 0, flat); depth = 1 - flat; }
    }
    return { list, beta, alpha, zoom, tx, ty, depth };
  }

  /* ---- copy for bars 3–5: two slots on the frame's own diagonal; each new line pushes the last one out ---- */
  const COPY_F = 112, COPY_TR = -0.035;
  const TL_SEQ = [[4.02, 'MESSAGES'], [6.0, 'ONE IDEA.'], [8.0, 'CREATE'], [10.0, null]];
  const BR_SEQ = [[5.0, 'CONNECT.'], [6.0, null], [7.0, 'MANY VOICES.'], [8.0, null], [9.5, 'IMPACT.'], [10.0, null]];
  function slot(t, seq, lines, top, pitch) {
    let k = -1; for (let i = 0; i < seq.length; i++) if (seq[i][0] <= t) k = i;
    if (k < 0) return;
    const u = expoInOut(seg(t, seq[k][0], 0.38));
    const show = [];
    if (seq[k][1]) show.push([lines[seq[k][1]], (1 - u) * pitch]);
    if (u < 1 && k > 0 && seq[k - 1][1]) show.push([lines[seq[k - 1][1]], -u * pitch]);
    if (!show.length) return;
    clipOpen(rectD(-10, top, W + 20, pitch));
    for (const [L, dy] of show) drawLine(L, BLACK, RED, 0, dy);
    gClose();
  }
  function copy(t) {
    const cap = measure('H', 900, COPY_F, 0).cap, pad = COPY_F * 0.16, pitch = cap + 2 * pad;
    slot(t, TL_SEQ, SLOT_TL, 96 - pad, pitch);
    slot(t, BR_SEQ, SLOT_BR, 984 - cap - pad, pitch);
  }
  /* ---- bar 4: indexing and measurement ---- */
  const seg2 = (a, b, u) => [a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]];
  function measures(t, cam) {
    return;
    const out = expoIn(seg(t, 8.0, 0.24)), HG = 64;
    let ln = '', lab = '';
    const L = (a, b, u) => { const [p, q] = seg2(a, b, u); ln += `M${fx(p[0])} ${fx(p[1])}L${fx(q[0])} ${fx(q[1])}`; };
    const label = (s, p, al) => { const Lb = makeLine(s, 500, 15, 0.06, p[0], p[1], al); lab += ''; drawLine(Lb, BLACK, null); };
    const ua = expoOut(seg(t, 6.62, 0.32)) * (1 - out), ub = expoOut(seg(t, 6.7, 0.32)) * (1 - out);
    const P = (x, y, z) => projF(cam, x, y, z);
    if (ua > 0) {
      L(P(gx(0), gy(0) - 30), P(gx(9), gy(0) - 30), ua);
      for (let i = 0; i <= 9; i++) if (i / 9 <= ua) L(P(gx(i), gy(0) - 30), P(gx(i), gy(0) - 44), 1);
    }
    if (ub > 0) {
      L(P(gx(0) - 30, gy(0)), P(gx(0) - 30, gy(5)), ub);
      for (let i = 0; i <= 5; i++) if (i / 5 <= ub) L(P(gx(0) - 30, gy(i)), P(gx(0) - 44, gy(i)), 1);
    }
    if (ln) push(`<path d="${ln}" stroke="${BLACK}" stroke-width="1.5" fill="none"/>`);
    if (ua > 0) for (let i = 0; i < 9; i++) if ((i + 0.5) / 9 <= ua) label(String(i + 1).padStart(2, '0'), P(gx(i) + 60, gy(0) - 56), 'center');
    if (ub > 0) for (let i = 0; i < 5; i++) if ((i + 0.5) / 5 <= ub) label(String.fromCharCode(65 + i), P(gx(0) - 60, gy(i) + 66), 'center');
    // the voices: measured out from the one idea, ring by ring
    const o = P(CX, CY, HG);
    let rl = '', n = 0; const dots = [];
    RINGS.forEach((ring, ri) => ring.forEach(([cc, rr], k) => {
      n++;
      const u = expoOut(seg(t, RING_T[ri] + 0.03 * k + 0.06, 0.26)) * (1 - out);
      if (u <= 0) return;
      const p = P(gx(cc) + 60, gy(rr) + 60, HG), [a, b] = seg2(o, p, u);
      rl += `M${fx(a[0])} ${fx(a[1])}L${fx(b[0])} ${fx(b[1])}`;
      if (u > 0.98) dots.push([p, n]);
    }));
    if (rl) push(`<path d="${rl}" stroke="${RED}" stroke-width="2" fill="none"/>`);
    for (const [p, n2] of dots) { rect(p[0] - 4, p[1] - 4, 8, 8, RED); label(String(n2).padStart(2, '0'), [p[0] + 12, p[1] + 22], 'left'); }
    // reach: the cross carries on to the frame
    const ur = expoOut(seg(t, 7.72, 0.3)) * (1 - out);
    if (ur > 0) {
      let rd = '';
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [a, b] = seg2(P(CX + dx * 4.5 * CELL, CY + dy * 2.5 * CELL, 0), P(CX + dx * 30 * CELL, CY + dy * 30 * CELL, 0), ur); rd += `M${fx(a[0])} ${fx(a[1])}L${fx(b[0])} ${fx(b[1])}`; }
      push(`<path d="${rd}" stroke="${BLACK}" stroke-width="1.2" stroke-dasharray="2 6" fill="none"/>`);
    }
  }

  /* ============================== BARS 6–7: make your mark ============================== */
  function quadModuleRects() {
    return QUAD.map((q) => { const ns = q.r < 2 ? -1 : 1, ew = q.c < 4 ? -1 : 1; return { q: q.q, c: q.c, r: q.r, rect: cellRect(gx(q.c) + ew * 60, gy(q.r) + ns * 60) }; });
  }
  const MODS6 = quadModuleRects();
  function compressedRect(m, u) {
    const B = LB[QKEY[m.q]], cc = m.c < 4 ? m.c : m.c - 5, rr = m.r < 2 ? m.r : m.r - 3;
    const sub = [B[0] + B[2] * cc / 4, B[1] + B[3] * rr / 2, B[2] / 4, B[3] / 2];
    return [lerp(m.rect[0], sub[0], u), lerp(m.rect[1], sub[1], u), lerp(m.rect[2], sub[2], u), lerp(m.rect[3], sub[3], u)];
  }
  const CUT_O = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((j) => j * 250);
  const CUT_T = { R: [12.5, 12.56, 12.6], E: [12.625], D: [12.75, 12.75, 12.8], Z: [12.875, 12.9] };
  function cutPiece(cut, prog, color) {
    if (prog <= 0) return;
    const [ox, oy] = cut.o, [ax, ay] = cut.a, L = cut.len * prog, px = -ay, py = ax, F = 400;
    clipOpen(ptsD([[ox - ax * 4 + px * F, oy - ay * 4 + py * F], [ox + ax * L + px * F, oy + ay * L + py * F], [ox + ax * L - px * F, oy + ay * L - py * F], [ox - ax * 4 - px * F, oy - ay * 4 - py * F]]));
    poly(cut.p, color); gClose();
  }
  function markScene(t) {
    rect(-10, -10, W + 20, H + 20, WHITE);
    if (t < 12.5) {
      // beats 21–25: the four blocks fold away into the one red idea; MAKE, YOUR and MARK. are cut in on clear
      // paper; each word then fills into a solid block, the red full stop grows into the fourth, and the four
      // blocks become the Redz mark. Words and blocks never overlap, and no two blocks ever cross
      const col = expoInOut(seg(t, 10.5, 0.32));
      if (col < 1) {
        // each of the four blocks closes up into one solid shape and folds, whole, into the red square
        const QC = {};
        for (const m of MODS6) { const r = m.rect, q = QC[m.q] || (QC[m.q] = { x: 0, y: 0, n: 0 }); q.x += r[0] + r[2] / 2; q.y += r[1] + r[3] / 2; q.n++; }
        const k = Math.pow(1 - col, 1.5);
        let ms = '';
        for (const m of MODS6) {
          const r = m.rect, q = QC[m.q], qx = q.x / q.n, qy = q.y / q.n, cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
          const nx = lerp(qx, CX, col) + (cx - qx) * k, ny = lerp(qy, CY, col) + (cy - qy) * k, sw = (r[2] + GAP * Math.min(1, col * 3)) * k, sh = (r[3] + GAP * Math.min(1, col * 3)) * k;
          ms += rectD(nx - sw / 2, ny - sh / 2, sw, sh);
        }
        push(`<path d="${ms}" fill="${BLACK}"${SEAM(BLACK)}/>`);
      }
      // the words, cut in by a diagonal wipe with a red blade
      const ins = [10.68, 10.93, 11.18];
      const boxes = L6.map(wordBox);
      L6.forEach((L, i) => {
        const a = expoOut(seg(t, ins[i], 0.22));
        if (a <= 0) return;
        const f = expoInOut(seg(t, 11.58 + 0.06 * i, 0.22)), mx = expoInOut(seg(t, 11.9, 0.3)), my = expoInOut(seg(t, 12.05, 0.3));
        const B = boxes[i];
        // into the mark: each block slides across into its column, then up or down into place, so no two blocks ever cross
        if (mx > 0) { const T = LB[QKEY[i]]; rect(lerp(B[0], T[0], mx), lerp(B[1], T[1], my), lerp(B[2], T[2], mx), lerp(B[3], T[3], my), BLACK, SEAM(BLACK)); return; }
        const top = L.base - L.M.cap - 40, bot = L.base + 40, [i0, i1] = lineInk(L), x0 = i0 - 260, x1 = i1 + 260;
        const ex = lerp(x0, x1, a), sk = (y) => (y - L.base) * DIR[0] / DIR[1];
        clipOpen(ptsD([[x0 + sk(top), top], [ex + sk(top), top], [ex + sk(bot), bot], [x0 + sk(bot), bot]]));
        drawLine(L, BLACK, null);
        gClose();
        // the word fills into its block by a sweep along the same diagonal
        if (f > 0) { const bt = B[1], bb = B[1] + B[3], ef = lerp(B[0] - 10, B[0] + B[2] - sk(bt) + 4, f); clipOpen(ptsD([[B[0] - 400, bt], [ef + sk(bt), bt], [ef + sk(bb), bb], [B[0] - 400, bb]])); rect(B[0], B[1], B[2], B[3], BLACK); gClose(); }
        if (a < 1) { clipOpen(rectD(-10, top, W + 20, bot - top)); poly([[ex + sk(top) - 5, top], [ex + sk(top) + 5, top], [ex + sk(bot) + 5, bot], [ex + sk(bot) - 5, bot]], RED); gClose(); }
      });
      // the one red idea: it moves to where MARK.'s full stop will be and waits; MARK. lands on it; then it grows into the fourth block
      {
        // the full stop keeps a clear gap from the K, wider than the keylines, so the two blocks never touch
        const L = L6[2], KB = boxes[2], dot = [Math.max(L.x0 + L.sq[0], KB[0] + KB[2] + 2 * GAP + 1), L.base + L.sq[1], L.sq[2], L.sq[2]], C0 = [CX - MOD / 2, CY - MOD / 2, MOD, MOD];
        const v = expoInOut(seg(t, 10.74, 0.36)), mx = expoInOut(seg(t, 11.9, 0.3)), my = expoInOut(seg(t, 12.05, 0.3)), T = LB.Z;   // moves in step with MARK
        let r = [0, 1, 2, 3].map((j) => lerp(C0[j], dot[j], v));
        // it grows as a square, standing on its baseline, then rises into place with the others
        if (mx > 0) { const hh = lerp(dot[3], T[3], mx), bb = lerp(dot[1] + dot[3], T[1] + T[3], my); r = [lerp(dot[0], T[0], mx), bb - hh, lerp(dot[2], T[2], mx), hh]; }
        const c = mx > 0 ? toHex(RGB[RED].map((x, j) => lerp(x, RGB[BLACK][j], expoInOut(seg(t, 12.0, 0.3))))) : RED;
        rect(r[0], r[1], r[2], r[3], c, SEAM(c));
      }
      // the cuts slot into the blocks: R E / D Z
      if (t >= 12.5 - 1e-9) { gOpen(LOGO_TF); for (const k of QKEY) CUTS[k].forEach((c, i) => cutPiece(c, expoOut(seg(t, CUT_T[k][i], 0.13)), WHITE)); gClose(); }
      return;
    }
    // from beat 26: the logo itself
    const exact = t >= 13.0;
    const logo = (fg, bg, ex) => {
      gOpen(LOGO_TF);
      for (const k of QKEY) {
        if (ex) { push(`<path d="${LOGO[k].d}" fill="${fg}" fill-rule="evenodd"/>`); continue; }
        const b = LOGO[k].box; rect(b[0], b[1], b[2], b[3], fg);
        CUTS[k].forEach((c, i) => cutPiece(c, expoOut(seg(t, CUT_T[k][i], 0.13)), bg));
      }
      gClose();
    };
    logo(BLACK, WHITE, exact);
    const bw = 2400 * expoInOut(seg(t, 13.0, 0.58));
    if (bw > 0) { clipOpen(ptsD(bandPts(-bw / 2, bw / 2))); rect(-10, -10, W + 20, H + 20, RED); logo(WHITE, RED, true); gClose(); }
    // THE / COMM. slide out from behind the blocks
    const theU = expoOut(seg(t, 13.5, 0.32)), comU = expoOut(seg(t, 13.62, 0.32));
    gOpen(LOGO_TF);
    if (theU > 0) { clipOpen(rectD(400, 300, 400, 390.16 - 300 - 0.5)); gOpen(`translate(0 ${fx((1 - theU) * 34)})`); push(`<path d="${LOGO.THE.d}" fill="${WHITE}" fill-rule="evenodd"/>`); gClose(); gClose(); }
    if (comU > 0) { clipOpen(rectD(600, 632.635 + 0.5, 300, 60)); gOpen(`translate(0 ${fx(-(1 - comU) * 34)})`); push(`<path d="${LOGO.COMM.d}" fill="${WHITE}" fill-rule="evenodd"/>`); gClose(); gClose(); }
    gClose();
  }
  /* ---- beats 29–30: the lockup breathes, then closes back into the red square ---- */
  function loopScene(t) {
    const pz = 1 + 0.026 * smooth(seg(t, 14.0, 0.5)) * (1 - expoInOut(seg(t, 14.5, 0.5)));
    const close = expoInOut(seg(t, 14.5, 0.5)), half = lerp(1000, 240, close) * pz;
    rect(-10, -10, W + 20, H + 20, WHITE);
    rect(CX - half, CY - half, half * 2, half * 2, RED);
    const shrink = 1 - expoIn(seg(t, 14.5, 0.46));
    clipOpen(rectD(CX - half, CY - half, half * 2, half * 2));
    gOpen(`matrix(${pz} 0 0 ${pz} ${fx(CX - pz * CX)} ${fx(CY - pz * CY)})`); gOpen(LOGO_TF);
    if (shrink > 0) for (const k of QKEY) {
      const b = LOGO[k].box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
      push(`<path d="${LOGO[k].d}" fill="${WHITE}" fill-rule="evenodd" transform="matrix(${fx(shrink * 1e4) / 1e4} 0 0 ${fx(shrink * 1e4) / 1e4} ${fx(cx - shrink * cx)} ${fx(cy - shrink * cy)})"/>`);
    }
    push(`<path d="${LOGO.THE.d} ${LOGO.COMM.d}" fill="${WHITE}" fill-rule="evenodd"/>`);
    gClose(); gClose(); gClose();
  }

  /* ============================== layout and the frame at t ============================== */
  function layout() {
    IDEAS = makeLine('IDEAS.', 900, 300, -0.045, CX, 0, 'center');
    IDEAS.base = CY + IDEAS.M.cap / 2;
    { const q = IDEAS.sq, inkL = IDEAS.x0 + IDEAS.M.left, inkR = IDEAS.x0 + q[0] + q[2]; IDEAS.x0 += CX - (inkL + inkR) / 2; }
    const m = measure('MESSAGES.', 900, 100, -0.045), F2 = Math.floor(100 * 1728 / (m.right - m.left));
    const cap2 = measure('BECOME', 900, F2, -0.045).cap, lead = F2 * 0.9, b1 = CY + (cap2 + lead) / 2 - lead;
    L2a = makeLine('BECOME', 900, F2, -0.045, 96, b1, 'left');
    L2b = makeLine('MESSAGES.', 900, F2, -0.045, 96, b1 + lead, 'left');
    const F6 = 296, lead6 = F6 * 0.98, cap6 = measure('MAKE', 900, F6, -0.045).cap, b6 = CY + (cap6 + 2 * lead6) / 2 - 2 * lead6;
    L6 = ['MAKE', 'YOUR', 'MARK.'].map((w, i) => makeLine(w, 900, F6, -0.045, 96, b6 + i * lead6, 'left'));
    const cap = measure('H', 900, COPY_F, 0).cap;
    for (const [, w] of TL_SEQ) if (w) SLOT_TL[w] = makeLine(w, 900, COPY_F, COPY_TR, 96, 96 + cap, 'left');
    for (const [, w] of BR_SEQ) if (w) SLOT_BR[w] = makeLine(w, 900, COPY_F, COPY_TR, 1824, 984, 'right');
  }
  function drawFrame(t) {
    if (t < 2.5) { drawSparkScene(t, sparkState(t), lerp(1, 2.5, expoInOut(seg(t, 2.0, 0.56))), t >= 2.0); return; }
    if (t < 3.5) {
      // beat 6: the frame is cut into six strips along the diagonal; they shuttle IDEAS. out and the message in
      const st = sparkState(t), k = lerp(1, 2.5, expoInOut(seg(t, 2.0, 0.56))), D = 1960, n = 6, span = 2240;
      const mX = lerp(W + 80, 0, expoOut(seg(t, 3.0, 0.46)));
      for (let i = 0; i < n; i++) {
        const o0 = -span / 2 + span * i / n - 0.5, o1 = o0 + span / n + 1, sg = i % 2 ? 1 : -1;
        const e = expoInOut(seg(t, 2.52 + 0.035 * i, 0.5)), off = sg * D * e;
        clipOpen(ptsD(bandPts(o0, o1)));
        if (e < 1) { gOpen(`translate(${fx(DIR[0] * off)} ${fx(DIR[1] * off)})`); clipOpen(FRAME_D); drawSparkScene(t, st, k, true); gClose(); gClose(); }
        if (e > 0) { const o2 = off - sg * D; gOpen(`translate(${fx(DIR[0] * o2)} ${fx(DIR[1] * o2)})`); clipOpen(FRAME_D); scene2B(t, t >= 3.0 ? mX : null); gClose(); gClose(); }
        gClose();
      }
      return;
    }
    if (t < 4.5) { modulesScene(t); if (t >= 4.0) copy(t); return; }
    if (t < 10.5) {
      const Wd = world3D(t);
      const cam = render3D(Wd);
      measures(t, cam);
      copy(t);
      return;
    }
    if (t < 14.0) { markScene(t); return; }
    loopScene(t);
  }

  /* ---------------- grain: seeded, fine, one pattern per 60th of a second ---------------- */
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let grainTile = null, GT = 256, grainAmt = 1;
  function makeGrain() {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = GT;
    const g = grainTile.getContext('2d'), im = g.createImageData(GT, GT), rnd = mulberry(1977);
    for (let i = 0; i < GT * GT; i++) {
      const v = (rnd() + rnd() + rnd() + rnd() - 2) * 0.062 * grainAmt;     // ≈ σ 0.036
      const a = Math.min(0.12, Math.abs(v)), c = v > 0 ? 255 : 0;
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = c; im.data[i * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(im, 0, 0);
  }
  function drawGrain(t, cv) {
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    if (grainAmt <= 0) return;
    const f = ((Math.round(t * 60) % 900) + 900) % 900, r = mulberry(4242 + f * 7919);
    const ox = Math.floor(r() * GT), oy = Math.floor(r() * GT);
    for (let y = -oy; y < cv.height; y += GT) for (let x = -ox; x < cv.width; x += GT) ctx.drawImage(grainTile, x, y);
  }
  // contact-occlusion footprint: a softened square, computed (not sampled), so it is the same everywhere
  function aoDataURL() {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N);
    const erf = (x) => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
    const sg = 0.075, prof = (u) => 0.5 * (erf((u - 0.25) / (sg * Math.SQRT2)) - erf((u - 0.75) / (sg * Math.SQRT2)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = prof((x + 0.5) / N) * prof((y + 0.5) / N), i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = Math.round(255 * v); }
    g.putImageData(im, 0, 0); return c.toDataURL('image/png');
  }

  /* ---------------- boot ---------------- */
  const svg = document.getElementById('film'), frameG = document.getElementById('frame'), grainCv = document.getElementById('grain');
  {
    let defs = `<image id="ao" href="${aoDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none"/>`;
    for (const w of [500, 700, 900]) for (const ch in GLY[w].g) if (GLY[w].g[ch].b) defs += `<path id="${gid(w, ch)}" d="${GLY[w].g[ch].d}"/>`;
    document.getElementById('static').innerHTML = defs;
  }
  const params = new URLSearchParams(location.search);
  if (params.has('grain')) grainAmt = +params.get('grain');
  makeGrain();
  layout();
  function sizeGrain() {
    const r = svg.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (grainCv.width !== w || grainCv.height !== h) { grainCv.width = w; grainCv.height = h; }
  }
  let last = -1;
  function seek(t) {
    t = Math.min(DUR, Math.max(0, +t || 0));
    S = []; DEFS = []; NID = 0;
    drawFrame(t);
    frameG.innerHTML = `<defs>${DEFS.join('')}</defs>${S.join('')}`;
    drawGrain(t, grainCv);
    last = t;
    return t;
  }
  window.seek = seek;
  window.filmDuration = DUR;
  window.frameSVG = (t) => { seek(t); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080"><defs>${document.getElementById('static').innerHTML}</defs>${frameG.innerHTML}</svg>`; };

  /* playback: wall-clock time drives seek(); space or click pauses, arrows step one frame */
  let playing = !params.has('t'), t0 = performance.now(), tNow = +(params.get('t') || 0);
  sizeGrain(); seek(tNow);
  function tick(now) { if (playing) { tNow = ((now - t0) / 1000) % DUR; seek(tNow); } requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
  const toggle = () => { playing = !playing; if (playing) t0 = performance.now() - tNow * 1000; };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (!playing && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { tNow = ((tNow + (e.code === 'ArrowRight' ? 1 : -1) / 60) % DUR + DUR) % DUR; seek(tNow); }
  });
  svg.addEventListener('click', toggle);
  window.addEventListener('resize', () => { sizeGrain(); seek(last < 0 ? 0 : last); });
  window.filmReady = Promise.resolve(true);
})();
