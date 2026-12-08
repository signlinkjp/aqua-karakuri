// UI回帰: ホーム→7モード→問題一覧→問題→戻る、設定、図鑑、実験、制作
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
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const { server, url } = await serve(ROOT);
await page.goto(url + '/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__AQ_READY === true);
await page.evaluate(() => { const o = document.getElementById('opening'); if (o) o.remove(); });
const out = {};
await page.click('text=７つのモード'); await page.waitForTimeout(300);
out.modes = await page.evaluate(() => document.querySelectorAll('[data-mode]').length);
await page.click('[data-mode="2"]'); await page.waitForTimeout(300);
out.questions = await page.evaluate(() => document.querySelectorAll('[data-question]').length);
await page.click('[data-question="3"]'); await page.waitForTimeout(900);
out.question = await page.evaluate(() => ({ title: state ? DATA.modes[2].questions[3].title : '', lab: !!document.querySelector('.aq-lab'), view: document.querySelector('.aq-lab') && document.querySelector('.aq-lab').dataset.view }));
await page.click('#aq-hint'); await page.waitForTimeout(200);
out.hint = await page.evaluate(() => document.querySelector('#aq-notice').textContent.slice(0, 24));
await page.click('#prev'); await page.waitForTimeout(600);
out.prev = await page.evaluate(() => document.querySelector('h1').textContent);
await page.click('#home'); await page.waitForTimeout(300);
await page.click('text=自由実験 10種'); await page.waitForTimeout(300);
out.experiments = await page.evaluate(() => document.querySelectorAll('[data-exp]').length);
await page.click('[data-exp="0"]'); await page.waitForTimeout(500);
out.experiment = await page.evaluate(() => !!document.querySelector('#ex-0'));
await page.click('#home'); await page.waitForTimeout(300);
await page.click('text=水のふしぎ図鑑 100項目'); await page.waitForTimeout(300);
out.entries = await page.evaluate(() => document.querySelectorAll('[data-entry]').length);
await page.click('#home'); await page.waitForTimeout(300);
await page.click('text=オリジナル装置制作'); await page.waitForTimeout(300);
out.builder = await page.evaluate(() => document.querySelectorAll('[data-part]').length);
await page.click('#home'); await page.waitForTimeout(200);
await page.click('text=科学用語辞典'); await page.waitForTimeout(300);
out.terms = await page.evaluate(() => document.querySelectorAll('[data-term]').length);
await page.click('#home'); await page.waitForTimeout(200);
await page.click('text=設定'); await page.waitForTimeout(200);
await page.click('#settings'); await page.waitForTimeout(200);
out.errors = errs.slice(0, 5);
console.log(JSON.stringify(out, null, 1));
await browser.close(); server.close();
