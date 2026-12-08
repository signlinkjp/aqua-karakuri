import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri/dist';
const OUT = '/workspace/downloads/aqua-karakuri/shots';
fs.mkdirSync(OUT, { recursive: true });
async function serve(root) {
  const http = await import('node:http'); const fs2 = await import('node:fs');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs2.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    fs2.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, () => r({ server, url: 'http://127.0.0.1:' + server.address().port })));
}
const libs = '/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], env: { ...process.env, LD_LIBRARY_PATH: fs.existsSync(libs) ? libs + ':' + (process.env.LD_LIBRARY_PATH || '') : (process.env.LD_LIBRARY_PATH || '') } });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ja-JP', hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const { server, url } = await serve(ROOT);
await page.goto(url + '/index.html', { waitUntil: 'load' });
await page.evaluate(() => { const o = document.getElementById('opening'); if (o) o.remove(); });
const list = [['M01-Q01', 0, 0], ['M02-Q01', 1, 0], ['M03-Q01', 2, 0], ['M04-Q01', 3, 0], ['M05-Q06', 4, 5], ['M05-Q01', 4, 0], ['M06-Q01', 5, 0], ['M07-Q05', 6, 4], ['M02-Q08', 1, 7], ['M03-Q02', 2, 1]];
for (const [id, m, q] of list) {
  await page.evaluate(([m, q]) => window.__AQ_OPEN(m, q), [m, q]);
  await page.waitForTimeout(900);
  const el = await page.$('.aq-stage');
  await el.screenshot({ path: path.join(OUT, 'scene-' + id + '.png') });
}
await browser.close(); server.close();
console.log('errors', errs.slice(0, 10), 'count', errs.length);
