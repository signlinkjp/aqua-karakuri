import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ja-JP'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});await page.waitForTimeout(1200);
console.log(await page.evaluate(()=>{
  const o=document.getElementById('opening');
  const cs=getComputedStyle(o), bs=getComputedStyle(document.body);
  const el=document.createElement('div'); el.style.cssText='position:fixed;inset:0;background:#ff0000;z-index:99999';
  document.body.appendChild(el);
  return {o:{op:cs.opacity,filter:cs.filter,blend:cs.mixBlendMode,transform:cs.transform,clip:cs.clipPath,visibility:cs.visibility,display:cs.display},body:{op:bs.opacity,filter:bs.filter,blend:bs.mixBlendMode}};
}));
await page.screenshot({path:'/workspace/downloads/aqua-karakuri/shots/dbg-red.png'});
await browser.close();server.close();
