// AQUA KARAKURI No.005 — ブラウザ実機相当の確認とスクリーンショット
// 1) オープニングの🩵 2) ホームの🩵 3) 初期状態の「確かめる」が通らないこと
// 4) 比較・観察を終えると合格すること 5) 3D描画とJSエラーなし
import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri-no005/www';
const OUT = '/workspace/downloads/aqua-karakuri/shots';
fs.mkdirSync(OUT, { recursive: true });

async function serve(root) {
  const http = await import('node:http');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, () => r({ server, url: 'http://127.0.0.1:' + server.address().port })));
}

const libs = '/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const env = { ...process.env, LD_LIBRARY_PATH: fs.existsSync(libs) ? libs + ':' + (process.env.LD_LIBRARY_PATH || '') : (process.env.LD_LIBRARY_PATH || '') };
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], env });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ja-JP', hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const { server, url } = await serve(ROOT);
await page.goto(url + '/index.html', { waitUntil: 'load' });

// --- opening ---
await page.waitForSelector('#op-title b', { timeout: 8000 });
await page.waitForTimeout(3400);
const opTitle = await page.textContent('#op-title b');
await page.screenshot({ path: OUT + '/no005-01-opening.png' });
await page.click('#skip-opening').catch(() => { });
await page.waitForTimeout(700);
await page.screenshot({ path: OUT + '/no005-02-home.png' });
const homeTitle = await page.textContent('#app h1');

// --- helpers ---
async function open(id) {
  const m = /^M(\d+)-Q(\d+)$/.exec(id);
  await page.evaluate(([mode, qi]) => { currentMode = mode; currentQuestion = qi; nav('question'); }, [Number(m[1]) - 1, Number(m[2]) - 1]);
  await page.waitForSelector('#aq-check', { timeout: 5000 });
  await page.waitForTimeout(400);
}
async function press() { await page.click('#aq-check'); await page.waitForTimeout(250); }
async function notice() { return (await page.textContent('#aq-notice')).replace(/\s+/g, ' ').trim(); }

const results = {};

// --- 1) 初期状態では合格しない（M01-Q01）---
await open('M01-Q01');
results.initialPress = await notice();
await press();
results.initialPressAfter = await notice();
results.initialSuccess = results.initialPressAfter.includes('成功');
await page.screenshot({ path: OUT + '/no005-03-initial-blocked.png' });

// 成功まで操作（水面1.7m）
await page.evaluate(() => { const el = document.querySelector('[data-ctl="h"]'); el.value = '1.7'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await press();
results.successAfterMove = (await notice()).includes('成功');
await page.screenshot({ path: OUT + '/no005-04-success.png' });

// --- 2) 観察型（M02-Q03 左右2地点）---
await open('M02-Q03');
await press();
results.obsInitialSuccess = (await notice()).includes('成功');
await page.click('[data-sel="side"][data-idx="1"]');
await page.waitForTimeout(150);
await press();
results.obsAfterSwitch = (await notice()).includes('成功');
await page.screenshot({ path: OUT + '/no005-05-observe.png' });

// --- 3) 3択の比較（M05-Q02 容器3つ）---
await open('M05-Q02');
await page.evaluate(() => { const el = document.querySelector('[data-ctl="d"]'); el.value = '1'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await press();
results.cmpOneSuccess = (await notice()).includes('成功');
results.cmpOneMsg = await notice();
await page.click('[data-sel="tank"][data-idx="1"]'); await page.waitForTimeout(100);
await page.click('[data-sel="tank"][data-idx="2"]'); await page.waitForTimeout(100);
await press();
results.cmpThreeSuccess = (await notice()).includes('成功');
await page.screenshot({ path: OUT + '/no005-06-compare.png' });

// --- 4) 3Dシーンが描画されるか（M03-Q02 噴水）---
await open('M03-Q02');
await page.waitForTimeout(1500);
const canvasInfo = await page.evaluate(() => {
  const c = document.querySelector('canvas.aq-canvas') || document.querySelector('canvas');
  if (!c) return { canvas: false };
  return { canvas: true, w: c.width, h: c.height, inst: !!window.__AQ_3D_INST };
});
results.canvas = canvasInfo;
await page.screenshot({ path: OUT + '/no005-07-3d.png' });

// --- 5) ライセンス文書が開けるか ---
const licRes = await page.goto(url + '/THIRD-PARTY-LICENSES.txt');
results.licenseStatus = licRes.status();
results.licenseHasMit = (await page.textContent('body')).includes('MIT License');
await page.goto(url + '/index.html', { waitUntil: 'load' });
await page.waitForTimeout(500);

results.openingTitle = opTitle;
results.homeTitle = homeTitle;
results.errors = errors;
results.screenshots = ['no005-01-opening.png','no005-02-home.png','no005-03-initial-blocked.png','no005-04-success.png','no005-05-observe.png','no005-06-compare.png','no005-07-3d.png'];
fs.writeFileSync('/workspace/downloads/aqua-karakuri/no005-browser-checks.json', JSON.stringify(results, null, 1));
console.log(JSON.stringify(results, null, 1));
await browser.close();
server.close();
if (errors.length || results.initialSuccess || !results.successAfterMove || !results.obsAfterSwitch || !results.cmpThreeSuccess || results.cmpOneSuccess || results.licenseStatus !== 200) {
  console.error('FAIL');
  process.exit(1);
}
console.log('PASS browser checks');
