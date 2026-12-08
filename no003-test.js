const fs=require('fs'),vm=require('vm'),assert=require('assert');
const q=JSON.parse(fs.readFileSync('dist/questions.json')).modes.flatMap(m=>m.questions);
const ctx=vm.createContext({Math});vm.runInContext(fs.readFileSync('dist/challenge-extra.js','utf8'),ctx);
const extra=vm.runInContext('EXTRA',ctx);
assert.equal(q.length,70);assert.equal(new Set(q.map(x=>x.id)).size,70);assert.equal(Object.keys(extra).length,63);for(const id of Object.keys(extra))assert(q.some(x=>x.id===id));
for(const z of Object.values(extra)){let initial=z.controls.map(c=>c.initial),r=z.measure(initial);assert(Number.isFinite(r.metric));assert.equal(typeof r.ok,'boolean');assert(r.text&&r.unit);}
let unreached=[];for(const [id,z] of Object.entries(extra)){let values=z.controls.map(c=>c.choices?c.choices.map((_,i)=>i):Array.from({length:Math.min(1001,Math.round((c.max-c.min)/c.step)+1)},(_,i)=>+(c.min+i*c.step).toFixed(6)));let found=false;function search(i,a){if(found)return;if(i===values.length){try{found=!!z.measure(a).ok}catch{}return}for(let v of values[i]){search(i+1,[...a,v]);if(found)return}}search(0,[]);if(!found)unreached.push(id)}assert.deepEqual(unreached,[]);let signatures=new Set(Object.values(extra).map(z=>z.apparatus));assert.equal(signatures.size,63);console.log('PASS: 70 challenge IDs, 63 new apparatus, finite measured values, 63 reachable success states');
