const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const job = JSON.parse(fs.readFileSync(process.argv[2]));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(8767, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage();
  pg.on('console', m => { const t = m.text(); if (!t.includes('GL Driver')) console.log(t); });
  pg.on('pageerror', e => console.log('err:', e.message));
  await pg.goto(`http://localhost:8767/bike.html?w=${job.w}&h=${job.h}`);
  await pg.waitForFunction('window.__ready', null, { timeout: 300000 });
  if (job.look) await pg.evaluate(l => Object.assign(window.P, l), job.look);
  fs.mkdirSync(job.out, { recursive: true });
  for (const f of job.frames) {
    const t0 = Date.now();
    const data = await pg.evaluate(f => window.renderFrame(f.az, f.el, f.dist, f.tx, f.ty, f.tz, f.fov, f.ox || 0, f.oy || 0, f.crop || null), f);
    fs.writeFileSync(path.join(job.out, f.name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    console.log('frame', f.name, Date.now() - t0, 'ms');
  }
  await b.close(); srv.close();
});
