// usage: node shoot.js <html> <outdir> <scale> <grain> t1 t2 ...
const { chromium } = require('playwright');
(async () => {
  const [html, out, scale, grain, ...ts] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +scale });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + html + '?t=0&grain=' + grain);
  await p.evaluate(() => window.filmReady);
  for (const t of ts) {
    const ms = await p.evaluate((t) => { const a = performance.now(); window.seek(+t); return performance.now() - a; }, t);
    await p.screenshot({ path: `${out}/t${(+t).toFixed(3).padStart(6, '0')}.png` });
    console.log(t, ms.toFixed(1) + 'ms');
  }
  if (errs.length) console.log('ERRORS', errs.slice(0, 5));
  await b.close();
})();
