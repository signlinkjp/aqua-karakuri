import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',reducedMotion:'no-preference'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});
for (const ms of [200,600,1200,2000,3200,4400]) {
  await page.waitForTimeout(ms===200?200:ms-(ms===600?200:ms===1200?600:ms===2000?1200:ms===3200?2000:3200));
  const st=await page.evaluate(()=>{const o=document.getElementById('opening');return {t:Math.round(performance.now()),exists:!!o,op:o?getComputedStyle(o).opacity:null,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};});
  console.log(ms, JSON.stringify(st));
}
await browser.close();server.close();
