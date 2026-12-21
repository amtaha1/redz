const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const [W, H] of [[1440, 820], [390, 844], [768, 1024], [844, 390]]) {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.goto('file:///home/user/redz-ride-section.html'); await page.waitForTimeout(2000);
    const rows = [];
    for (let k = 0; k <= 40; k++) {
      const p = k / 40;
      await page.evaluate((p) => { const s = document.getElementById('ride'); const top = s.getBoundingClientRect().top + scrollY; scrollTo(0, Math.round(top + p * (s.offsetHeight - innerHeight))); }, p);
      await page.waitForTimeout(k ? 400 : 1200);
      rows.push(await page.evaluate(() => {
        const row = document.querySelector('[data-wrow]'), st = document.querySelector('[data-stage]').getBoundingClientRect();
        const spans = [...document.querySelectorAll('[data-wd]')].map((s) => { const r = s.getBoundingClientRect(); return [Math.round(r.left - st.left), Math.round(r.right - st.left)]; });
        const bike = document.querySelector('[data-bike]').getBoundingClientRect();
        const cb = document.querySelector('.rz-colB'); 
        return { fs: parseFloat(getComputedStyle(row).fontSize).toFixed(0), spans, bike: [Math.round(bike.left - st.left), Math.round(bike.top - st.top), Math.round(bike.width)], copyB: cb.offsetTop + cb.offsetHeight, rowTop: Math.round(row.getBoundingClientRect().top - st.top) };
      }));
    }
    console.log(W + 'x' + H, 'fs', rows[0].fs, 'copyB', rows[0].copyB, 'rowTop', rows[0].rowTop);
    rows.forEach((r, k) => { if (k % 2 === 0) console.log((k / 40).toFixed(2), JSON.stringify(r.spans), 'bike', JSON.stringify(r.bike)); });
    await page.close();
  }
  await browser.close();
})();
