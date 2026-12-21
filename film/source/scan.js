// renders every 60th of a second small, measures change between neighbours (pops, holds)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 384, height: 216 }, deviceScaleFactor: 1 });
  await p.goto('file://' + process.argv[2] + '?t=0&grain=0');
  await p.evaluate(() => window.filmReady);
  const res = [];
  let prev = null;
  const cv = await p.evaluateHandle(() => { const c = document.createElement('canvas'); c.width = 384; c.height = 216; return c; });
  for (let f = 0; f <= 900; f++) {
    await p.evaluate((t) => window.seek(t), f / 60);
    const buf = await p.screenshot({ type: 'png' });
    res.push(buf.toString('base64'));
  }
  fs.writeFileSync('scan.json', JSON.stringify(res));
  await b.close();
})();
