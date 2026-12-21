P='/tmp/claude-0/s/539233116462/scratchpad/'
s=open(P+'Main.live18.html').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:90]; s=s.replace(a,b)
rep('<section id="ride" class="rz-track" data-scene="bike" data-poster="1" style="height: calc(var(--rz-vh, 820px) * (1 + var(--rz-on, 0) * 2.6))">',
    '<section id="ride" class="rz-track" data-scene="bike" data-poster="1" style="height: calc(var(--rz-vh, 820px) * (1 + var(--rz-on, 0) * 4.8))">')
rep('data-hi="/_blob/15844a2f96bf83d8fae8eb72de732d91"','data-hi="/_blob/96f2283c0f82dfbcb6035b5749c342f8 25 230 500;/_blob/428a83b8c6cc610b920e9107229a471f 60 1019 520;/_blob/392d511ab6c5efffe27a4fe8ae512a9b 110 920 170"')
rep('aria-label="A red and black touring motorcycle rides out through a cut in a red block, then the camera pushes in close on its front wheel"',
    'aria-label="A red and black touring motorcycle rides out through a cut in a red block; the camera crash-zooms into its exhaust, front wheel and headlight under the words Ride, Build and Lead"')
rep('<svg data-cut="1" class="rz-cut"','<div data-zscrim="1" class="rz-zscrim"></div>\n<div data-zword="1" class="rz-zword" aria-hidden="true"><span data-zw="1"></span><span style="color: #C60000">.</span></div>\n<svg data-cut="1" class="rz-cut"')
rep('.rz-cutbike{position:absolute;inset:0;z-index:3}','''.rz-cutbike{position:absolute;inset:0;z-index:3}
.rz-zscrim{position:absolute;inset:0;z-index:4;background:#0E0E0E;opacity:0;pointer-events:none}
.rz-zword{position:absolute;left:0;right:0;top:50%;z-index:5;text-align:center;white-space:nowrap;font-weight:900;letter-spacing:-.05em;line-height:.8;font-size:clamp(76px,min(21vw,34vh),380px);color:#F3F0E9;opacity:0;transform:translateY(-50%);pointer-events:none;will-change:transform,opacity}''')
rep("halves: all(el, '[data-half]'),","halves: all(el, '[data-half]'), zword: el.querySelector('[data-zword]'), zw: el.querySelector('[data-zw]'), zscrim: el.querySelector('[data-zscrim]'),")
i=s.index('  _s_bike(S, p, q, c) {'); j=s.index('  _cutDraw(cv, x, LAST, z, X, Y, W, H, band) {')
k=s.index("  // the giant word's size and the words' places along the row")
scene=r'''  _s_bike(S, p, q, c) {
    // THROUGH THE CUT, then three crash zooms. The film's red block opens on the R's leg (56.67°) and slides off both sides;
    // the bike rides out. Then, three times: a very fast zoom into one part of the bike under a big word (RIDE, BUILD, LEAD),
    // a hold, a very fast zoom back out while the bike turns to its next angle
    const { ss, lerp } = this.U, cv = S.bkc;
    const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const crash = (x) => (x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2);
    this._bikeLoad(cv);
    if (cv && !cv._his && cv.getAttribute('data-hi')) {
      cv._his = {};
      cv.getAttribute('data-hi').split(';').forEach((e) => {
        const [u, f, x0, y0] = e.trim().split(/\s+/); const im = new Image(); im.decoding = 'async';
        im.onload = () => { im._ok = 1; cv._key = ''; }; im.src = u; cv._his[+f] = { im, x0: +x0, y0: +y0 };
      });
    }
    const W = S.stage.clientWidth || c.W, H = S.stage.clientHeight || c.H, up = W < H * 0.8;
    const P = c.poster ? 0.92 : p;
    const B = [{ f: 25, x: 440, y: 660, w: 'RIDE' }, { f: 60, x: 1229, y: 680, w: 'BUILD' }, { f: 110, x: 1130, y: 330, w: 'LEAD' }];
    const T0 = 0.12, BL = 0.24, bi = Math.max(0, Math.min(2, Math.floor((P - T0) / BL))), u = P < T0 ? 0 : Math.min(1.2, (P - T0 - bi * BL) / BL);
    const inB = P >= T0 && P < T0 + 3 * BL;
    // the camera angle: into the first view during the opening, then turning to the next view while zoomed out
    let T;
    if (P < T0) T = io(ss(0.02, T0, P)) * B[0].f;
    else if (!inB) T = B[2].f;
    else T = bi < 2 && u > 0.8 ? lerp(B[bi].f, B[bi + 1].f, io((u - 0.8) / 0.2)) : B[bi].f;
    const b = S.el._bk || (S.el._bk = { x: T, last: T, idle: 0 });
    if (c.poster) b.x = T; else {
      b.idle = Math.abs(T - b.last) < 0.002 ? b.idle + 1 : 0; b.last = T;
      const goal = b.idle > 10 ? Math.round(T) : T, d = goal - b.x;
      b.x = Math.abs(d) > 30 || Math.abs(d) < 0.004 ? goal : b.x + d * 0.22;
    }
    // the block: cut through its centre; the halves slide sideways until both have left the screen
    const a = 56.67 * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    const cx = W / 2, cy = H / 2, S0 = Math.min(W, H) * (up ? 0.62 : 0.5), far = Math.max(W, H);
    const open = io(ss(0.01, 0.11, P)), side = lerp(S0, Math.max(S0, up ? H * 0.5 : H * 0.8), io(ss(0.03, 0.11, P)));
    const gap = lerp(S0 * 0.065, W + side * 1.4 + 40, open);
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + x * side / 2, cy + y * side / 2]);
    const sd = (pt) => (pt[0] - cx) * dy - (pt[1] - cy) * dx;
    const half = (sg) => {
      const out = [];
      for (let i = 0; i < 4; i++) {
        const A = sq[i], Bp = sq[(i + 1) % 4], sa = sd(A) * sg, sb = sd(Bp) * sg;
        if (sa >= 0) out.push(A);
        if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]); }
      }
      return out.map((pt) => (pt[0] + sg * gap / 2).toFixed(1) + ',' + pt[1].toFixed(1)).join(' ');
    };
    if (S.halves.length === 2) { this._attr(S.halves[0], 'points', half(1)); this._attr(S.halves[1], 'points', half(-1)); }
    // the bike, drawn into a screen-sized canvas: its frame box (1600 x 1068 units) at scale z
    const BW = Math.min(up ? W * 0.94 : W * 0.6, (up ? H * 0.42 : H * 0.62) * 1.5), z0 = (BW / 1600) * lerp(up ? 0.5 : 0.42, 1, io(ss(0.02, T0, P)));
    // the zoom: in fast, a slow drift while held, out fast
    const zin = inB ? crash(ss(0, 0.2, u)) : 0, zout = inB ? crash(ss(0.6, 0.8, u)) : 0, zz = zin * (1 - zout);
    const F = B[bi], zEnd = Math.max(W / 300, H / 250) * (1 + 0.07 * ss(0.2, 0.6, u));
    const z = z0 * Math.pow(zEnd / z0, zz);
    const ox = lerp(800, F.x, zz), oy = lerp(1068 * (up ? 0.56 : 0.58), F.y, zz);
    const L = far * 3, h2 = gap / 2, band = P < 0.11 ? [[-L, h2], [L, h2], [L, -h2], [-L, -h2]].map(([uu, v]) => [cx + dx * uu + v, cy + dy * uu]) : null;
    this._cutDraw(cv, b.x, z, cx - ox * z, cy - oy * z, W, H, band);
    this._set(S.bike, 'opacity', ss(S0 * 0.2, S0 * 0.36, gap).toFixed(3));   // no slivers of bike in the thin slit
    // the word lands just after the zoom, a touch large, and settles; it leaves as the zoom pulls out
    const wa = inB ? ss(0.1, 0.2, u) * (1 - ss(0.56, 0.64, u)) : 0;
    if (S.zw && S.zw.textContent !== F.w) S.zw.textContent = F.w;
    this._set(S.zword, 'opacity', wa.toFixed(3));
    this._set(S.zword, 'transform', 'translateY(-50%) scale(' + (1 + 0.18 * (1 - io(ss(0.1, 0.24, u)))).toFixed(4) + ')');
    this._set(S.zscrim, 'opacity', (0.34 * zz).toFixed(3));
    const cop = ss(0.88, 0.94, P);
    this._set(S.cutcopy, 'opacity', cop.toFixed(3));
    this._set(S.cutnote, 'opacity', cop.toFixed(3));
    return p > 0.985 ? 'plate' : 'fg';
  }
  _cutDraw(cv, x, z, X, Y, W, H, band) {
    const fr = cv && cv._fr; if (!fr || !fr.length) return;
    const N = fr.length, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv._key = ''; }
    let a = Math.min(N - 1, Math.max(0, Math.round(x)));
    if (!fr[a]._ok) { let f = -1; for (let d = 0; d < N && f < 0; d++) { if (fr[a - d] && fr[a - d]._ok) f = a - d; else if (fr[a + d] && fr[a + d]._ok) f = a + d; } a = f; }
    if (a < 0) return;
    const hs = cv._his && cv._his[a], hi = hs && hs.im._ok && z * dpr > 0.9 ? hs : null;
    const key = a + ':' + w + 'x' + h + ':' + z.toFixed(5) + ':' + X.toFixed(2) + ':' + Y.toFixed(2) + ':' + (band ? band[0][0].toFixed(1) + ',' + band[0][1].toFixed(1) : '-') + ':' + (hi ? 1 : 0);
    if (cv._key === key) return; cv._key = key;
    const g = cv._g || (cv._g = cv.getContext('2d'));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.save();
    if (band) { g.beginPath(); band.forEach((pt, i) => (i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1]))); g.closePath(); g.clip(); }
    if (hi) {
      // the close-up: a 4x render of 420 x 320 frame units around this view's focus, drawn over the frame where it reaches
      const hx = X + hi.x0 * z, hy = Y + hi.y0 * z, hw = 420 * z, hh = 320 * z;
      if (hx > 0 || hy > 0 || hx + hw < W || hy + hh < H) g.drawImage(fr[a], X, Y, 1600 * z, 1068 * z);
      const s0x = Math.max(0, (0 - hx) / z * 4), s0y = Math.max(0, (0 - hy) / z * 4), s1x = Math.min(1680, (W - hx) / z * 4), s1y = Math.min(1280, (H - hy) / z * 4);
      if (s1x > s0x && s1y > s0y) g.drawImage(hi.im, s0x, s0y, s1x - s0x, s1y - s0y, hx + s0x * z / 4, hy + s0y * z / 4, (s1x - s0x) * z / 4, (s1y - s0y) * z / 4);
    } else g.drawImage(fr[a], X, Y, 1600 * z, 1068 * z);
    g.restore();
  }
'''
s=s[:i]+scene+s[k:]
open(P+'Main.live19.html','w').write(s)
import re
sc=re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>',s,re.S).group(1)
print('lt',len(re.findall(r'<[a-zA-Z/]',sc)),sc.count('{{'),sc.count('}}'))
open(P+'site19_script.js','w').write(sc)
