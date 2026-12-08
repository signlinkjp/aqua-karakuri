// AQUA KARAKURI No.004 — 最終スクリーンショットと動作動画
import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri/dist';
const OUT = '/workspace/downloads/aqua-karakuri';
const SHOTS = OUT + '/shots';
fs.mkdirSync(SHOTS, { recursive: true });
async function serve(root) {
  const http = await import('node:http'); const fs2 = await import('node:fs');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs2.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs2.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, () => r({ server, url: 'http://127.0.0.1:' + server.address().port })));
}
const libs = '/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const env = { ...process.env, LD_LIBRARY_PATH: fs.existsSync(libs) ? libs + ':' + (process.env.LD_LIBRARY_PATH || '') : (process.env.LD_LIBRARY_PATH || '') };
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], env });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ja-JP', hasTouch: true, isMobile: true, reducedMotion: 'no-preference', recordVideo: { dir: OUT + '/video-raw', size: { width: 390, height: 844 } } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const { server, url } = await serve(ROOT);
await page.goto(url + '/index.html', { waitUntil: 'load' });
const t0 = Date.now();
const at = async ms => { const w = ms - (Date.now() - t0); if (w > 0) await page.waitForTimeout(w); };
await at(600);
await page.screenshot({ path: SHOTS + '/final-01-opening.png' });
await at(1750);
await page.screenshot({ path: SHOTS + '/final-02-opening-title.png' });
await at(5200);
await page.screenshot({ path: SHOTS + '/final-03-home.png' });

// 3D 水車 → 成功
await page.evaluate(() => window.__AQ_OPEN(0, 0));
await page.waitForTimeout(2000);
await page.screenshot({ path: SHOTS + '/final-04-3d-wheel.png' });
await page.evaluate(() => { const r = document.querySelector('[data-ctl="h"]'); r.value = '3.2'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(900);
await page.click('#aq-check');
await page.waitForTimeout(1200);
await page.screenshot({ path: SHOTS + '/final-05-3d-wheel-success.png' });

// 2D 断面（双子のタンク）
await page.evaluate(() => window.__AQ_OPEN(0, 1));
await page.waitForTimeout(900);
await page.screenshot({ path: SHOTS + '/final-06-2d-tanks.png' });

// 2D ペットボトル
await page.evaluate(() => window.__AQ_OPEN(4, 0));
await page.waitForTimeout(900);
await page.click('[data-sel="hole"][data-idx="2"]');
await page.waitForTimeout(500);
await page.screenshot({ path: SHOTS + '/final-07-2d-bottle.png' });

// 噴水アーチ
await page.evaluate(() => window.__AQ_OPEN(2, 1));
await page.waitForTimeout(2000);
await page.evaluate(() => { const r = document.querySelector('[data-ctl="angle"]'); r.value = '45'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(1200);
await page.screenshot({ path: SHOTS + '/final-08-3d-fountain-45.png' });

// ダム
await page.evaluate(() => window.__AQ_OPEN(3, 0));
await page.waitForTimeout(2000);
await page.evaluate(() => { const r = document.querySelector('[data-ctl="t"]'); r.value = '15'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(900);
await page.screenshot({ path: SHOTS + '/final-09-3d-dam.png' });

// 深海
await page.evaluate(() => window.__AQ_OPEN(1, 0));
await page.waitForTimeout(2200);
await page.screenshot({ path: SHOTS + '/final-10-3d-sub.png' });

// 浮力（船）
await page.evaluate(() => window.__AQ_OPEN(4, 5));
await page.waitForTimeout(2000);
await page.click('[data-sel="shape"][data-idx="1"]');
await page.waitForTimeout(1200);
await page.screenshot({ path: SHOTS + '/final-11-3d-boat.png' });

// 配管盤
await page.evaluate(() => window.__AQ_OPEN(5, 0));
await page.waitForTimeout(700);
for (const i of [1, 2, 3, 7, 11]) await page.click('[data-pb="' + i + '"]');
await page.waitForTimeout(500);
await page.screenshot({ path: SHOTS + '/final-12-pipeboard.png' });
await page.click('#aq-check');
await page.waitForTimeout(900);
await page.screenshot({ path: SHOTS + '/final-13-pipeboard-success.png' });

// 開発用テスト・計画・設定
await page.evaluate(() => window.__AQ_GO('devtest'));
await page.waitForTimeout(600);
await page.screenshot({ path: SHOTS + '/final-14-devtest.png', fullPage: false });
await page.evaluate(() => window.__AQ_GO('plan'));
await page.waitForTimeout(400);
await page.screenshot({ path: SHOTS + '/final-15-plan.png' });
await page.evaluate(() => window.__AQ_GO('settings'));
await page.waitForTimeout(400);
await page.screenshot({ path: SHOTS + '/final-16-settings.png' });

await ctx.close();
await browser.close();
server.close();
const vids = fs.readdirSync(OUT + '/video-raw').filter(f => f.endsWith('.webm'));
if (vids.length) {
  fs.copyFileSync(OUT + '/video-raw/' + vids[0], OUT + '/aqua-karakuri-no004-demo.webm');
  console.log('video', vids[0], fs.statSync(OUT + '/aqua-karakuri-no004-demo.webm').size);
}
console.log('shots done; errors:', errors.slice(0, 6));
