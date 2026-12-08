// AQUA KARAKURI No.004 — 実ブラウザ検証・スクリーンショット
import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri/dist';
const OUT = '/workspace/downloads/aqua-karakuri/shots';
fs.mkdirSync(OUT, { recursive: true });

async function serve(root) {
  const http = await import('node:http');
  const fs2 = await import('node:fs');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs2.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    fs2.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, () => r({ server, url: 'http://127.0.0.1:' + server.address().port })));
}

const libs = '/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser = await pw.chromium.launch({
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  env: { ...process.env, LD_LIBRARY_PATH: fs.existsSync(libs) ? libs + ':' + (process.env.LD_LIBRARY_PATH || '') : (process.env.LD_LIBRARY_PATH || '') }
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ja-JP', hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const { server, url } = await serve(ROOT);
await page.goto(url + '/index.html', { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(OUT, '01-opening.png') });
await page.waitForTimeout(3600);
await page.screenshot({ path: path.join(OUT, '02-home.png') });

// open a 3D question via direct state
await page.evaluate(() => { window.__AQ_OPEN(0, 0); });
console.log('errors so far', errs.slice(0, 8));
console.log('has lab', await page.evaluate(() => !!document.querySelector('.aq-lab')));
console.log('canvas', await page.evaluate(() => { const c = document.querySelector('.aq-canvas'); return c ? [c.clientWidth, c.clientHeight, !!window.THREE] : null; }));
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(OUT, '03-q-m01-01.png') });
await browser.close(); server.close();
console.log('done', errs.length);
