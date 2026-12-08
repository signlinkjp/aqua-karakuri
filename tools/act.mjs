import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri/dist';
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
const result = {};

// 1) slider question
await page.evaluate(() => window.__AQ_OPEN(0, 0));
await page.waitForTimeout(400);
await page.evaluate(() => { const r = document.querySelector('[data-ctl="h"]'); r.value = '3'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(300);
await page.click('#aq-check');
await page.waitForTimeout(400);
result.m0101 = await page.evaluate(() => ({ notice: document.querySelector('#aq-notice').textContent.slice(0, 60), ok: document.querySelector('#aq-notice').className, cleared: JSON.parse(localStorage.getItem('mizu-v03')||'{}').cleared }));
result.m0101shot = '/workspace/downloads/aqua-karakuri/shots/act-M01-Q01-success.png';
await page.screenshot({ path: result.m0101shot, fullPage: false });

// 2) hints + answer
await page.evaluate(() => window.__AQ_OPEN(0, 1));
await page.waitForTimeout(300);
await page.click('#aq-hint'); await page.click('#aq-hint'); await page.click('#aq-hint');
result.hints = await page.evaluate(() => ({ label: document.querySelector('#aq-hint').textContent, notice: document.querySelector('#aq-notice').textContent.slice(0, 80) }));
await page.click('#aq-answer');
result.answer = await page.evaluate(() => document.querySelector('#aq-result').textContent.slice(0, 80));

// 3) board
await page.evaluate(() => window.__AQ_OPEN(5, 0));
await page.waitForTimeout(300);
for (const i of [1, 2, 3, 7, 11]) await page.click('[data-pb="' + i + '"]');
await page.waitForTimeout(200);
await page.click('#aq-check');
await page.waitForTimeout(300);
result.board = await page.evaluate(() => ({ notice: document.querySelector('#aq-notice').textContent.slice(0, 60), cls: document.querySelector('#aq-notice').className }));
await page.screenshot({ path: '/workspace/downloads/aqua-karakuri/shots/act-M06-Q01.png' });

// 4) compare gating
await page.evaluate(() => window.__AQ_OPEN(4, 0));
await page.waitForTimeout(300);
await page.evaluate(() => { const r = document.querySelector('[data-ctl="hole"]'); });
await page.click('[data-sel="hole"][data-idx="2"]');
await page.click('#aq-check');
await page.waitForTimeout(200);
result.compare = await page.evaluate(() => document.querySelector('#aq-notice').textContent.slice(0, 120));

// 5) devtest page
await page.evaluate(() => window.__AQ_GO('devtest'));
await page.waitForTimeout(500);
result.devtest = await page.evaluate(() => document.querySelector('#app').textContent.replace(/\s+/g, ' ').slice(0, 140));
await page.screenshot({ path: '/workspace/downloads/aqua-karakuri/shots/act-devtest.png' });

// 6) plan page
await page.evaluate(() => window.__AQ_GO('plan'));
await page.waitForTimeout(300);
result.plan = await page.evaluate(() => document.querySelector('#app').textContent.replace(/\s+/g, ' ').slice(0, 120));

await browser.close(); server.close();
console.log(JSON.stringify(result, null, 1));
console.log('errors', errs.slice(0, 10));
