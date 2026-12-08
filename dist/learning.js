const TERM_COLLATORS={ja:new Intl.Collator('ja'),en:new Intl.Collator('en')};
const HINT_OBSERVE={
 'M04-Q05':'今の水量と、容器に入る上限を見比べよう。',
 'M04-Q06':'流れ込む量と、下流へ出せる量を見比べよう。',
 'M04-Q08':'比べる二つの量をそれぞれ確かめよう。',
 'M04-Q09':'前半と後半で入る水の量が変わる点を見よう。',
 'M04-Q10':'途中の水量と最後の水量の両方を見よう。'
};
const HINT_PRINCIPLES={
 'M01':'水面の高さ、通り道の抵抗、出口の条件を分けて考えよう。',
 'M02':'深さ、密度、内外の圧力差を区別して考えよう。',
 'M03':'水の速さだけでなく、角度や空中にいる時間も考えよう。',
 'M04':'一定時間に入る水と出る水の差が、ためた量の変化になる。',
 'M05':'水面からの深さ、押しのけた水、空気の役割を分けよう。',
 'M06':'つながり、流れる向き、水面の高低差を別々に調べよう。',
 'M07':'深さによる圧力、浮力、海の流れや光を分けて考えよう。'
};
const HINT_CLUES={
 'M01':'操作する条件を一つだけ変え、流れと圧力の変化を比べよう。',
 'M02':'候補の中で一番厳しい深さや圧力条件を確認しよう。',
 'M03':'出口と着地点の高さを固定して、軌道の変化を観察しよう。',
 'M04':'各区間の水量を順に記録し、途中の上限も確かめよう。',
 'M05':'予想を立てて、比較したい条件以外は同じにしてみよう。',
 'M06':'水が通れる道を入口から出口まで目で追ってみよう。',
 'M07':'生き物の条件と探査機の条件を重ねて見よう。'
};
function hintStages(q){const mode=q.id.slice(0,3);let x=typeof EXTRA!=='undefined'&&EXTRA[q.id];return [HINT_OBSERVE[q.id]||q.hints[0]||'図のどの条件が違うか観察しよう。',x?`${x.apparatus}では「${x.controls[0].label}」が測定値にどう関わるかを考えよう。${HINT_PRINCIPLES[mode]}`:HINT_PRINCIPLES[mode],x?`「${x.controls[0].label}」を変え、${x.controls[1]?.label||'測定値'}との違いを記録しよう。${HINT_CLUES[mode]}`:HINT_CLUES[mode]]}
function failureAnalysis(q,choice){const selected=q.options[choice]||'';let focus='変わる条件と変わらない条件を分けよう。';if(/高さ|水面|深|浅/.test(selected))focus='高さや深さを水面から測って比べよう。';else if(/圧力|流量|水量|L|kPa/.test(selected))focus='圧力・流量・たまった量を混同していないか確認しよう。';else if(/大き|小さ|増|減|半分|倍/.test(selected))focus='どちらの量を比較しているか、単位も含めて確認しよう。';return `その予想では条件を見落としているかもしれません。${focus} 必要なら次のヒントを開けます。`}
function glossaryMatches(text){const candidates=[];for(const [id,aliases] of Object.entries(TERM_ALIASES))for(const alias of aliases){if(alias.length<2)continue;let at=0;while((at=text.indexOf(alias,at))>=0){candidates.push({id,start:at,end:at+alias.length});at+=alias.length}}candidates.sort((a,b)=>a.start-b.start||b.end-a.end);let chosen=[],end=0;for(const c of candidates)if(c.start>=end){chosen.push(c);end=c.end}return chosen}
function linkedTerms(text,escapeHtml){let result='',cursor=0;for(const m of glossaryMatches(text)){result+=escapeHtml(text.slice(cursor,m.start))+`<button class="term-link" type="button" data-term="${m.id}" aria-label="科学用語 ${escapeHtml(text.slice(m.start,m.end))}の解説">${escapeHtml(text.slice(m.start,m.end))}<span aria-hidden="true"> ⓘ</span></button>`;cursor=m.end}return result+escapeHtml(text.slice(cursor))}
function termLocked(term,q,cleared){if(!q||cleared)return false;const aliases=TERM_ALIASES[term.id]||[term.ja];return (QUESTION_TERM_LOCKS[q.id]||[]).includes(term.id)||aliases.some(s=>s.length>1&&q.answer.includes(s))}
function termSvg(term){const color=term.category==='水圧'?'#297bd4':term.category==='力'?'#1b9d8d':'#388bb1';return `<svg viewBox="0 0 300 145" role="img" aria-label="${term.ja}の模式図" class="term-diagram"><rect x="35" y="18" width="105" height="110" rx="8" fill="none" stroke="${color}" stroke-width="4"/><path d="M39 56 H136 V124 H39 Z" fill="#65c5ee" opacity=".7"/><path d="M39 56 H136" stroke="${color}" stroke-width="3"/><circle class="term-dot" cx="88" cy="94" r="9" fill="${color}"/><path d="M140 94 H243" stroke="${color}" stroke-width="3" marker-end="url(#arrow)"/><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="${color}"/></marker></defs><text x="155" y="82" fill="#173e54" font-size="15">${term.category}</text></svg>`}
function glossaryIndex(term,filter,lang){const value=filter.trim().toLocaleLowerCase();return GLOSSARY.filter(t=>(!value||[t.ja,t.en,t.short,t.detail,t.category].some(s=>s.toLocaleLowerCase().includes(value)))&&(term==='全分類'||t.category===term)).sort((a,b)=>TERM_COLLATORS[lang].compare(lang==='en'?a.en:a.ja,lang==='en'?b.en:b.ja))}

function relatedTerms(term){return GLOSSARY.filter(t=>t.id!==term.id&&(t.category===term.category||t.encyclopediaId===term.encyclopediaId)).slice(0,3)}
