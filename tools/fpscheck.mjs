import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ja-JP'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});await page.waitForFunction(()=>window.__AQ_READY===true);await page.evaluate(()=>{const o=document.getElementById('opening');if(o)o.remove();});
for (const [m,q,name] of [[0,0,'wheel'],[0,0,'wheel2'],[1,1,'sub-window'],[3,2,'dam-wall']]){
  await page.evaluate(([m,q])=>window.__AQ_OPEN(m,q),[m,q]);
  await page.waitForTimeout(2500);
  const r=await page.evaluate(async()=>{const f=[];let last=performance.now(),st=last;await new Promise(res=>{const t=x=>{f.push(x-last);last=x;if(x-st<4000)requestAnimationFrame(t);else res();};requestAnimationFrame(t);});f.sort((a,b)=>a-b);const avg=f.reduce((n,v)=>n+v,0)/f.length;return {fps:+(1000/avg).toFixed(1),avg:+avg.toFixed(1),p95:+f[Math.floor(f.length*0.95)].toFixed(1),n:f.length};});
  console.log(name, JSON.stringify(r));
}
await browser.close();server.close();
