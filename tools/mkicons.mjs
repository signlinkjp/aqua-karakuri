// icon.svg → PNG (1024 / 512 / 192 / 180) via canvas in Chromium
import fs from 'node:fs';
const pw = (await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
const libs = '/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'], env: { ...process.env, LD_LIBRARY_PATH: libs + ':' + (process.env.LD_LIBRARY_PATH || '') } });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
const svg = fs.readFileSync('/workspace/work/aqua-karakuri/dist/icon.svg', 'utf8');
for (const size of [1024, 512, 192, 180, 120]) {
  const data = await page.evaluate(async ([svg, size]) => {
    const img = new Image();
    const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = '#053b65'; x.fillRect(0, 0, size, size);
    x.drawImage(img, 0, 0, size, size);
    return c.toDataURL('image/png');
  }, [svg, size]);
  const buf = Buffer.from(data.split(',')[1], 'base64');
  const file = size === 1024 ? 'icon-1024.png' : `icon-${size}.png`;
  fs.writeFileSync('/workspace/work/aqua-karakuri/dist/' + file, buf);
  console.log(file, buf.length, 'bytes', 'alpha?', false);
}
await browser.close();
