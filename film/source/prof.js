const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.goto('file://' + process.argv[2] + '?t=7.25');
  await p.waitForTimeout(300);
  const c = await p.context().newCDPSession(p);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 100 }); await c.send('Profiler.start');
  await p.evaluate(() => { for (let k = 0; k < 60; k++) window.seek(6.6 + k * 0.05); });
  const { profile } = await c.send('Profiler.stop');
  const self = {}; const byId = {}; for (const n of profile.nodes) byId[n.id] = n;
  const dt = {}; profile.samples.forEach((s, i) => { dt[s] = (dt[s] || 0) + (profile.timeDeltas[i] || 0); });
  for (const id in dt) { const n = byId[id]; const k = n.callFrame.functionName || '(anon)'; self[k] = (self[k] || 0) + dt[id]; }
  const tot = Object.values(self).reduce((a, b) => a + b, 0);
  Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(k.padEnd(28), (v / 1000).toFixed(0) + 'ms', (100 * v / tot).toFixed(1) + '%'));
  await b.close();
})();
