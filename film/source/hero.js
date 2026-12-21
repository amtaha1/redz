const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const shots = [[1.85, '01-ideas'], [5.6, '02-messages-connect'], [7.85, '03-one-idea-many-voices'], [9.9, '04-create-impact'], [11.5, '05-make-your-mark'], [14.2, '06-the-redz-comm']];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.argv[2] + '?t=0');
  for (const [t, name] of shots) {
    await p.evaluate((t) => window.seek(t), t);
    await p.screenshot({ path: `/home/user/redz-film/hero/hero-${name}.png` });
    const svg = await p.evaluate((t) => window.frameSVG(t), t);
    fs.writeFileSync(`/home/user/redz-film/hero/svg/hero-${name}.svg`, svg);
  }
  // loop check with grain on, full resolution
  await p.evaluate(() => window.seek(0)); await p.screenshot({ path: 'loop0.png' });
  await p.evaluate(() => window.seek(15)); await p.screenshot({ path: 'loop15.png' });
  console.log(errs.length ? errs : 'no errors');
  await b.close();
})();
