import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=root+p;if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[p.slice(p.lastIndexOf('.'))]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],env:{...process.env,LD_LIBRARY_PATH:libs+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ja-JP',reducedMotion:'no-preference',serviceWorkers:'block'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});await page.waitForFunction(()=>window.__AQ_READY===true);await page.evaluate(()=>{const o=document.getElementById('opening');if(o)o.remove();});
const [m,q,sel,name]=process.argv.slice(2); await page.evaluate(([m,q])=>window.__AQ_OPEN(+m,+q),[m,q]); await page.waitForTimeout(1600);
if(sel) { await page.click(sel); await page.waitForTimeout(1200); }
const el=await page.$('.aq-stage'); await el.screenshot({path:'/workspace/downloads/aqua-karakuri/shots/'+name});
await browser.close();server.close();
