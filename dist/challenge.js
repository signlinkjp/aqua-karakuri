// Seven first problems use direct observation and manipulation; remaining stages
// retain the v0.2 choice prototype until they receive individual physics handlers.
const CHALLENGE_IDS=new Set(['M01-Q01','M02-Q01','M03-Q01','M04-Q01','M05-Q01','M06-Q01','M07-Q01']);
let challengePath=new Set();
function challengeMarkup(q){switch(q.id){
 case 'M01-Q01':return `<label>タンクの水面 <output id="challenge-value">1.0</output> m<input id="challenge-range" type="range" min="1" max="5" step="0.1" value="1"></label><p id="challenge-observation">同じバルブで、水面の高さを変えて観察しよう。</p>`;
 case 'M02-Q01':return `<label>探査深度 <output id="challenge-value">5</output> m<input id="challenge-range" type="range" min="5" max="15" step="10" value="5"></label><p id="challenge-observation">２つの深さで、水による圧力を比べよう。</p>`;
 case 'M03-Q01':return `<label>水面の高さ <output id="challenge-value">2.0</output> m<input id="challenge-range" type="range" min="1" max="5" step="0.1" value="2"></label><p id="challenge-observation">出口は固定。噴き出す速さの変化を見よう。</p>`;
 case 'M04-Q01':return `<label>経過時間 <output id="challenge-value">0</output> 秒<input id="challenge-range" type="range" min="0" max="10" step="1" value="0"></label><p id="challenge-observation">流入10 L/s、放流6 L/sをそのままにして水量を観察しよう。</p>`;
 case 'M05-Q01':return `<p>水面からの深さを選んで圧力を測ろう。</p><div class="row">${[2,5,8].map(v=>`<button data-hole="${v}" aria-pressed="false">${v} cmの穴</button>`).join('')}</div><p id="challenge-observation">まだ測っていません。</p>`;
 case 'M06-Q01':return `<p>水源🚰から花🌼まで縦横の管をタップしてつなごう。</p><div class="grid challenge-grid">${Array.from({length:16},(_,i)=>`<button data-path="${i}" ${i===0||i===15?'disabled':''} aria-label="${i===0?'水源':i===15?'花':`管${i}`}" aria-pressed="false">${i===0?'🚰':i===15?'🌼':'・'}</button>`).join('')}</div><p id="challenge-observation">まだ水路はつながっていません。</p>`;
 case 'M07-Q01':return `<label>観察する深さ <output id="challenge-value">10</output> m<input id="challenge-range" type="range" min="0" max="20" step="1" value="10"></label><p id="challenge-observation">水面近くを探してみよう。</p>`
}}
function pathConnected(){const queue=[0],seen=new Set([0]);while(queue.length){let n=queue.shift();if(n===15)return true;for(let v of [n-4,n+4,n%4?n-1:-1,n%4<3?n+1:-1])if(v>=0&&v<16&&(v===15||challengePath.has(v))&&!seen.has(v)){seen.add(v);queue.push(v)}}return false}
function observeChallenge(q){const slider=document.querySelector('#challenge-range'),v=slider?Number(slider.value):0;switch(q.id){
 case 'M01-Q01':return [`理想噴出速度 ${Math.sqrt(2*9.81*v).toFixed(2)} m/s。初期の1mでは ${Math.sqrt(2*9.81).toFixed(2)} m/s。`,v>1];
 case 'M02-Q01':return [`水深${v}mのゲージ圧は約${(v*9.81).toFixed(1)}kPa。`,v===5];
 case 'M03-Q01':return [`理想噴出速度は約${Math.sqrt(2*9.81*v).toFixed(2)}m/s。初期2mでは約${Math.sqrt(2*9.81*2).toFixed(2)}m/s。`,v>2];
 case 'M04-Q01':return [`${v}秒後の水量変化は ${(10-6)*v}L。`,v>=1];
 case 'M05-Q01':return [challengeSelectedHole?`選んだ穴のゲージ圧は約${(challengeSelectedHole*.0981).toFixed(2)}kPa。`:'穴を選んでみよう。',challengeSelectedHole===8];
 case 'M06-Q01':return [pathConnected()?'水源から花まで水路がつながった。':'水路が途中で切れている。',pathConnected()];
 case 'M07-Q01':return [`水面から${v}m、ゲージ圧は約${(v*9.81).toFixed(1)}kPa。`,v<=3]
}}
let challengeSelectedHole=0;
function bindChallenge(q,onSuccess,notice){let touched=false,visitedDeep=false;const slider=document.querySelector('#challenge-range');if(slider)slider.oninput=()=>{touched=true;if(q.id==='M02-Q01'&&Number(slider.value)>=15)visitedDeep=true;document.querySelector('#challenge-value').textContent=slider.value;document.querySelector('#challenge-observation').textContent=observeChallenge(q)[0]};document.querySelectorAll('[data-hole]').forEach(b=>b.onclick=()=>{touched=true;challengeSelectedHole=Number(b.dataset.hole);document.querySelectorAll('[data-hole]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));document.querySelector('#challenge-observation').textContent=observeChallenge(q)[0]});document.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>{touched=true;const n=Number(b.dataset.path);if(challengePath.has(n))challengePath.delete(n);else challengePath.add(n);b.textContent=challengePath.has(n)?'●':'・';b.setAttribute('aria-pressed',challengePath.has(n)?'true':'false');document.querySelector('#challenge-observation').textContent=observeChallenge(q)[0]});document.querySelector('#challenge-check').onclick=()=>{const [observation,ok]=observeChallenge(q);if(ok&&touched&&(q.id!=='M02-Q01'||visitedDeep)){onSuccess(q);notice(`正解！ ${observation} ${q.explanation}`,true)}else notice(`まだ条件を満たしていません。${observation} 観察結果を比べてみよう。`)}}
