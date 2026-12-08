import fs from 'node:fs'; import path from 'node:path';
const pw=(await import('/workspace/work/mojiritori-game/node_modules/playwright/index.js')).default;
async function serve(root){const http=await import('node:http');const fs2=await import('node:fs');const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs2.existsSync(f)){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs2.createReadStream(f).pipe(res);});return new Promise(r=>server.listen(0,()=>r({server,url:'http://127.0.0.1:'+server.address().port})));}
const libs='/workspace/work/dorokei-game/.browser-libs/usr/lib/x86_64-linux-gnu';
const browser=await pw.chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],env:{...process.env,LD_LIBRARY_PATH:fs.existsSync(libs)?libs+':'+(process.env.LD_LIBRARY_PATH||''):(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ja-JP'});const page=await ctx.newPage();
const {server,url}=await serve('/workspace/work/aqua-karakuri/dist');
await page.goto(url+'/index.html',{waitUntil:'load'});
await page.evaluate(()=>{const o=document.getElementById('opening');if(o)o.remove();});
await page.evaluate(()=>window.__AQ_OPEN(2,1));await page.waitForTimeout(800);
console.log(await page.evaluate(()=>{
  const s=window.__AQ_LAST.scene;const info=[];
  s.traverse(o=>{if(o.isMesh){info.push([o.geometry.type, o.material.type, o.position.x.toFixed(2),o.position.y.toFixed(2),o.position.z.toFixed(2),o.material.color?('#'+o.material.color.getHexString()):'']);}});
  return info.slice(0,12);
}));
await page.evaluate(()=>{
  const s=window.__AQ_LAST.scene;
  s.traverse(o=>{if(o.isMesh&&o.geometry.type==='CircleGeometry'){o.material=new THREE.MeshBasicMaterial({color:0x0a5f8f});}});
});
await page.waitForTimeout(300);
const el=await page.$('.aq-stage');await el.screenshot({path:'/workspace/downloads/aqua-karakuri/shots/dbg-pool-flat.png'});
await browser.close();server.close();
