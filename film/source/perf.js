const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--disable-gpu-vsync'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await p.goto('file://' + process.argv[2]);
  const r = await p.evaluate(() => new Promise((res) => {
    // time seek() itself, then a full rendering frame, at 60 sample points across the film
    const out = []; let i = 0;
    const step = () => {
      if (i > 120) return res(out);
      const t = i * 15 / 120, a = performance.now(); window.seek(t); const js = performance.now() - a;
      requestAnimationFrame(() => { const b2 = performance.now(); requestAnimationFrame(() => { out.push([t, js, performance.now() - a]); i++; step(); }); });
    };
    step();
  }));
  const bucket = {}; for (const [t, js, all] of r) { const k = t < 4.5 ? '0-4.5 flat' : t < 10.5 ? '4.5-10.5 3D' : '10.5-15 flat'; (bucket[k] = bucket[k] || []).push(js); }
  for (const k in bucket) { const v = bucket[k].sort((a, b) => a - b); console.log(k, 'seek js median', v[v.length >> 1].toFixed(1), 'ms, max', v[v.length - 1].toFixed(1), 'ms'); }
  await b.close();
})();
