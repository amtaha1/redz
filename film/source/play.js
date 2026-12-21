const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/redz-film/redz-make-your-mark.html');
  const frames = await p.evaluate(() => new Promise((res) => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 3000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
  await p.screenshot({ path: 'play_a.png' });
  console.log('rAF frames in 3 s while playing:', frames, errs.length ? errs : 'no errors');
  await b.close();
})();
