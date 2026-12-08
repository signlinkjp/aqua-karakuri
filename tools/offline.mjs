// オフライン・保存復元・設定の検証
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
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'], env: { ...process.env, LD_LIBRARY_PATH: libs + ':' + (process.env.LD_LIBRARY_PATH || '') } });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ja-JP' });
const page = await ctx.newPage();
const { server, url } = await serve(ROOT);
const out = {};
await page.goto(url + '/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__AQ_READY === true);
await page.evaluate(() => { const o = document.getElementById('opening'); if (o) o.remove(); });
// 進捗を作る
await page.evaluate(() => window.__AQ_OPEN(0, 0));
await page.waitForTimeout(600);
await page.evaluate(() => { const r = document.querySelector('[data-ctl="h"]'); r.value = '3'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await page.click('#aq-check');
await page.waitForTimeout(600);
out.clearedBefore = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mizu-v03') || '{}').cleared || {}));
// リロードして復元
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__AQ_READY === true);
out.clearedAfterReload = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mizu-v03') || '{}').cleared || {}));
out.stillClearedInUI = await page.evaluate(() => !!window.state && !!state.cleared['M01-Q01']);
// 設定の保持
await page.evaluate(() => { state.settings.size = 'large'; persist(); });
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__AQ_READY === true);
out.sizePersisted = await page.evaluate(() => state.settings.size);
// オフライン（Service Worker が有効になるまで待つ）
await page.evaluate(async () => { if (navigator.serviceWorker) await navigator.serviceWorker.ready; });
await ctx.setOffline(true);
await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(1200);
out.offline = await page.evaluate(() => ({ ready: !!window.__AQ_READY, appText: document.querySelector('#app').textContent.slice(0, 30), hasData: typeof DATA !== 'undefined' && !!DATA }));
await ctx.setOffline(false);
// 設定画面の項目
await page.evaluate(() => window.__AQ_GO('settings'));
await page.waitForTimeout(300);
out.settingsItems = await page.evaluate(() => Array.from(document.querySelectorAll('#app input,#app select')).map(e => e.id).filter(Boolean));
await browser.close(); server.close();
console.log(JSON.stringify(out, null, 1));
