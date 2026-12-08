// AQUA KARAKURI No.004 — 実測（起動・FPS・メモリ・入力応答）
// 計測環境は headless Chromium + SwiftShader（ソフトウェアGL）。iPhone実機ではない。
import fs from 'node:fs';
import path from 'node:path';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const ROOT = '/workspace/work/aqua-karakuri/dist';
const OUT = '/workspace/downloads/aqua-karakuri';
fs.mkdirSync(OUT, { recursive: true });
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
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--js-flags=--expose-gc'], env: { ...process.env, LD_LIBRARY_PATH: fs.existsSync(libs) ? libs + ':' + (process.env.LD_LIBRARY_PATH || '') : (process.env.LD_LIBRARY_PATH || '') } });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ja-JP', hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const { server, url } = await serve(ROOT);
const t0 = Date.now();
await page.goto(url + '/index.html', { waitUntil: 'load' });
const nav = await page.evaluate(() => {
  const n = performance.getEntriesByType('navigation')[0];
  return { domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd, ttfb: n.responseStart, transfer: n.transferSize };
});
await page.waitForFunction(() => window.__AQ_READY === true);
const firstPaint = Date.now() - t0;
await page.evaluate(() => { const o = document.getElementById('opening'); if (o) o.remove(); });

// FPS: 3D問題を1つ開き、5秒間のrAF間隔
async function fpsFor(m, q, ms = 4000) {
  await page.evaluate(([m, q]) => window.__AQ_OPEN(m, q), [m, q]);
  await page.waitForTimeout(2400);
  return page.evaluate(async (ms) => {
    const frames = [];
    let last = performance.now(), start = last;
    await new Promise(res => {
      const tick = t => { frames.push(t - last); last = t; if (t - start < ms) requestAnimationFrame(tick); else res(); };
      requestAnimationFrame(tick);
    });
    frames.sort((a, b) => a - b);
    const avg = frames.reduce((n, v) => n + v, 0) / frames.length;
    return { frames: frames.length, avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1), p95Ms: +frames[Math.floor(frames.length * 0.95)].toFixed(2), worstMs: +frames[frames.length - 1].toFixed(2) };
  }, ms);
}
const fps = {
  'M01-Q01 3D 水車': await fpsFor(0, 0),
  'M02-Q01 3D 潜水艇': await fpsFor(1, 0),
  'M03-Q01 3D 噴水': await fpsFor(2, 0),
  'M04-Q01 3D ダム': await fpsFor(3, 0),
  'M05-Q06 3D 船': await fpsFor(4, 5),
  'M07-Q05 3D ウミガメ': await fpsFor(6, 4),
  'M05-Q01 2D ペットボトル': await fpsFor(4, 0)
};

// メモリ: 8問の3Dを順に開いた後のヒープとWebGLコンテキスト
await page.evaluate(() => { if (window.gc) window.gc(); });
const memBefore = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
for (const [m, q] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 4], [5, 1], [6, 2], [6, 5]]) {
  await page.evaluate(([m, q]) => window.__AQ_OPEN(m, q), [m, q]);
  await page.waitForTimeout(350);
}
await page.evaluate(() => { if (window.__AQ_3D_INST) window.__AQ_3D_INST.dispose(); window.__AQ_3D_INST = null; if (window.gc) window.gc(); });
await page.waitForTimeout(400);
const memAfter = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);

// 入力応答: セグメントボタン→次フレーム描画まで
await page.evaluate(() => window.__AQ_OPEN(4, 0));
await page.waitForTimeout(700);
const input = await page.evaluate(async () => {
  const times = [];
  const btns = Array.from(document.querySelectorAll('[data-sel]'));
  for (let i = 0; i < 10; i++) {
    const b = btns[i % btns.length];
    const t = performance.now();
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    b.click();
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  return { medianMs: +times[Math.floor(times.length / 2)].toFixed(1), maxMs: +times[times.length - 1].toFixed(1) };
});

// 画面遷移（ホーム→問題）の時間
const navTime = await page.evaluate(async () => {
  const t = performance.now();
  window.__AQ_GO('home');
  await new Promise(res => requestAnimationFrame(res));
  const home = performance.now() - t;
  const t2 = performance.now();
  window.__AQ_OPEN(3, 0);
  await new Promise(res => requestAnimationFrame(res));
  return { homeMs: +home.toFixed(1), questionMs: +(performance.now() - t2).toFixed(1) };
});

const report = {
  measuredAt: new Date().toISOString(),
  environment: {
    browser: 'headless Chromium (Playwright chromium-1255)',
    gpu: 'SwiftShader (software WebGL) — 実機GPUではない',
    viewport: '390x844 CSS px, deviceScaleFactor 2, isMobile, hasTouch',
    os: 'Linux x86_64 (開発コンテナ)',
    note: 'iPhone実機・Safariではありません。数値は開発環境の参考値で、実機性能を保証しません。'
  },
  startup: { ttfbMs: +nav.ttfb.toFixed(1), domContentLoadedMs: +nav.domContentLoaded.toFixed(1), loadMs: +nav.load.toFixed(1), firstInteractiveMs: firstPaint, transferKB: Math.round(nav.transfer / 1024) },
  fps,
  memoryMB: { before: memBefore, after: memAfter },
  inputLatencyMs: input,
  screenChangeMs: navTime,
  errors
};
fs.writeFileSync(OUT + '/performance-no004.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
await browser.close(); server.close();
