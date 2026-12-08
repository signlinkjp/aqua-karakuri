import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});
await page.evaluate(()=>{
  document.getElementById('opening').remove();
  const d=document.createElement('div');
  d.style.cssText='position:fixed;inset:0;z-index:99999;background:#20c040;display:grid;place-content:center;overflow:hidden;transition:opacity .4s';
  const c=document.createElement('canvas'); c.width=780;c.height=1688; c.style.cssText='position:absolute;inset:0;width:390px;height:844px';
  const x=c.getContext('2d'); x.fillStyle='#103050'; x.fillRect(0,0,780,1688); x.fillStyle='#ffcc00'; x.beginPath(); x.arc(390,600,180,0,7); x.fill();
  d.appendChild(c);
  const t=document.createElement('div'); t.textContent='TEST TITLE'; t.style.cssText='position:relative;color:#fff;font-size:40px;z-index:2';
  d.appendChild(t);
  document.body.appendChild(d);
});
await page.waitForTimeout(500);
await page.screenshot({path:'/workspace/downloads/aqua-karakuri/shots/dbg-min.png'});
await browser.close();server.close();
