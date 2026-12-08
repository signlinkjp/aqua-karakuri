import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});await page.waitForTimeout(800);
console.log(await page.evaluate(()=>({
  count:document.querySelectorAll('#opening').length,
  html:document.querySelector('#opening').outerHTML.slice(0,180),
  rect:(()=>{const r=document.querySelector('#opening').getBoundingClientRect();return [r.x,r.y,r.width,r.height];})(),
  z:getComputedStyle(document.querySelector('#opening')).zIndex,
  pos:getComputedStyle(document.querySelector('#opening')).position,
  anim:getComputedStyle(document.querySelector('#opening')).animationName,
  contentVis:getComputedStyle(document.querySelector('#opening')).contentVisibility
})));
await page.evaluate(()=>{const o=document.querySelector('#opening');o.style.cssText='position:fixed;inset:0;left:0;top:0;width:390px;height:844px;background:#20c040;z-index:99999;display:block';});
await page.waitForTimeout(300);
await page.screenshot({path:'/workspace/downloads/aqua-karakuri/shots/dbg-green.png'});
await browser.close();server.close();
