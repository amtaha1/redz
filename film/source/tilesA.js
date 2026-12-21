const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/redz-film/redz-make-your-mark.html?t=0');
  for (const t of [6.35, 6.85, 7.35, 7.85, 8.35]) { await p.evaluate((t) => window.seek(t), t); await p.screenshot({ path: `/tmp/claude-0/s/539233116462/scratchpad/A_t${t}.png` }); }
  console.log(errs.length ? errs : 'no errors'); await b.close();
})();
