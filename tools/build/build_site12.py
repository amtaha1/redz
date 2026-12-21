import re
P='/tmp/claude-0/s/539233116462/scratchpad/'
s=open(P+'Main.live11.html').read()
# --- markup: the ride section becomes "through the cut"
a=s.index('<section id="ride"'); b=s.index('</section>',a)+len('</section>')
old=s[a:b]
frames=re.search(r'data-frames="([^"]+)"',old).group(1)
new='''<section id="ride" class="rz-track" data-scene="bike" data-poster="1" style="height: calc(var(--rz-vh, 820px) * (1 + var(--rz-on, 0) * 2.6))">
<div class="rz-stage" data-stage="1" style="background: var(--rz-bg)">
<div data-bike="1" class="rz-cutbike" role="img" aria-label="A red and black touring motorcycle rides out through a cut in a red block as you scroll"><canvas data-bkc="1" class="rz-bikecv" data-frames="'''+frames+'''"></canvas></div>
<svg data-cut="1" class="rz-cut" aria-hidden="true"><polygon data-half="1" fill="#C60000" points=""/><polygon data-half="1" fill="#C60000" points=""/></svg>
<div data-cutcopy="1" class="rz-cutcopy">
<div style="font-size: clamp(12px, .9vw, 16px); font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--rz-mute)">The rider</div>
<h2 style="margin: 0; font-size: clamp(34px, 4.2vw, 84px); font-weight: 800; letter-spacing: -.045em; line-height: .94">Led from<br>the saddle<span style="color: #C60000">.</span></h2>
</div>
<p data-cutnote="1" class="rz-cutnote">Reda Gadallah rides. Redz works the same way: read the road, pick a line, commit to it.</p>
<div class="rz-grain"></div>
</div>
</section>'''
s=s[:a]+new+s[b:]
# --- styles
css='''.rz-cutbike{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform,clip-path;z-index:3}
.rz-cut{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:visible}
.rz-cutcopy{position:absolute;z-index:6;right:clamp(20px,5.5vw,88px);bottom:clamp(36px,8vh,96px);display:flex;flex-direction:column;align-items:flex-end;gap:12px;text-align:right;opacity:0}
.rz-cutnote{position:absolute;z-index:6;left:clamp(20px,5.5vw,88px);top:clamp(92px,13vh,140px);margin:0;max-width:24em;font-size:clamp(14px,1.05vw,19px);line-height:1.45;color:var(--rz-mute);opacity:0}
'''
i=s.index('.rz-bikewrap{'); s=s[:i]+css+s[i:]
# --- scan: the cut's two halves and the copy
s=s.replace("bkc: el.querySelector('[data-bkc]'), prog: el.querySelector('[data-prog]'),",
 "bkc: el.querySelector('[data-bkc]'), prog: el.querySelector('[data-prog]'), halves: all(el, '[data-half]'), cutcopy: el.querySelector('[data-cutcopy]'), cutnote: el.querySelector('[data-cutnote]'),",1)
# --- the scene
i=s.index('  _s_bike(S, p, q, c) {'); j=s.index('  // the giant word\'s size and the words\' places along the row')
scene=r'''  _s_bike(S, p, q, c) {
    // THROUGH THE CUT: the film's red block, cut on the R's leg (56.67°), opens as you scroll and the bike rides out through it
    const { ss, lerp } = this.U, cv = S.bkc, io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    this._bikeLoad(cv);
    const N = (cv && cv._fr && cv._fr.length) || 120;
    const W = S.stage.clientWidth || c.W, H = S.stage.clientHeight || c.H, up = W < H * 0.8;
    const P = c.poster ? 1 : p;
    // the camera walks from the rear three-quarter view to the side, easing after the scroll and resting on a whole frame
    const T = io(ss(0.1, 0.95, P)) * Math.round((N - 1) * 0.756);
    const b = S.el._bk || (S.el._bk = { x: T, last: T, idle: 0 });
    if (c.poster) b.x = T; else {
      b.idle = Math.abs(T - b.last) < 0.002 ? b.idle + 1 : 0; b.last = T;
      const goal = b.idle > 10 ? Math.round(T) : T, d = goal - b.x;
      b.x = Math.abs(d) > 30 || Math.abs(d) < 0.004 ? goal : b.x + d * 0.16;
    }
    // the block: a square at the centre, cut through its centre; the two halves part along the cut's normal and grow
    const a = 56.67 * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = dy, ny = -dx;
    const cx = W / 2, cy = H * (up ? 0.5 : 0.52), S0 = Math.min(W, H) * (up ? 0.62 : 0.5), far = Math.max(W, H);
    const open = io(ss(0.04, 0.92, P)), grow = io(ss(0.2, 1, P));
    const side = S0 * lerp(1, up ? 3.4 : 2.2 * far / Math.min(W, H), grow);
    const gap = lerp(S0 * 0.054, up ? W * 1.02 : W * 0.6, open);
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + x * side / 2, cy + y * side / 2]);
    const sd = (pt) => (pt[0] - cx) * nx + (pt[1] - cy) * ny;
    const half = (sg) => {
      const out = [];
      for (let i = 0; i < 4; i++) {
        const A = sq[i], B = sq[(i + 1) % 4], sa = sd(A) * sg, sb = sd(B) * sg;
        if (sa >= 0) out.push(A);
        if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
      }
      return out.map((pt) => (pt[0] + sg * nx * gap / 2).toFixed(1) + ',' + (pt[1] + sg * ny * gap / 2).toFixed(1)).join(' ');
    };
    if (S.halves.length === 2) { this._attr(S.halves[0], 'points', half(1)); this._attr(S.halves[1], 'points', half(-1)); }
    // the bike: drawn at its final size and scaled, so the canvas is never re-sized while you scroll
    const BW = Math.min(up ? W * 0.94 : W * 0.6, (up ? H * 0.42 : H * 0.62) * 1.5), BH = BW * 1068 / 1600;
    if (S.bike.__w !== BW) { S.bike.__w = BW; S.bike.style.width = BW.toFixed(1) + 'px'; S.bike.style.height = BH.toFixed(1) + 'px'; }
    this._bikeDraw(cv, b.x);
    const k = lerp(up ? 0.5 : 0.42, 1, io(ss(0.1, 1, P))), bx = cx - BW * k / 2, by = cy - BH * k * (up ? 0.56 : 0.58);
    this._set(S.bike, 'transform', 'translate3d(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px,0) scale(' + k.toFixed(4) + ')');
    // until the cut is wide open the bike is seen only through it: the band between the halves, in the bike's own units
    const L = far * 3, h2 = gap / 2, band = [[-L, h2], [L, h2], [L, -h2], [-L, -h2]].map(([u, v]) => [cx + dx * u + nx * v, cy + dy * u + ny * v]);
    const clip = P < 0.97 ? 'polygon(' + band.map((pt) => ((pt[0] - bx) / k).toFixed(1) + 'px ' + ((pt[1] - by) / k).toFixed(1) + 'px').join(',') + ')' : 'none';
    this._set(S.bike, 'clipPath', clip);
    this._set(S.bike, 'opacity', ss(S0 * 0.16, S0 * 0.3, gap).toFixed(3));   // no slivers of bike in the thin slit
    this._set(S.cutcopy, 'opacity', ss(0.8, 0.94, P).toFixed(3));
    this._set(S.cutnote, 'opacity', ss(0.86, 0.98, P).toFixed(3));
    return p > 0.985 ? 'plate' : 'fg';
  }
'''
s=s[:i]+scene+s[j:]
open(P+'Main.live12.html','w').write(s)
print('ok')
