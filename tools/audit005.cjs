// No.005 独立監査用の棚卸し: 70問の初期状態・判定・比較ゲート・失敗分析の答え漏れを一覧化
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const D = p => path.join(ROOT, 'dist', p);
const ctx = { console, Math, JSON };
ctx.globalThis = ctx;
vm.createContext(ctx);
const load = (f, tail) => vm.runInContext(fs.readFileSync(D(f), 'utf8') + (tail || ''), ctx);
load('aqua-specs.js', '\n;globalThis.AQUA_SPECS=AQUA_SPECS;');
load('aqua-board.js');
load('aqua-verify.js');
load('glossary.js', '\n;globalThis.GLOSSARY_BY_ID=GLOSSARY_BY_ID;');
const S = ctx.AQUA_SPECS;
const data = JSON.parse(fs.readFileSync(D('questions.json'), 'utf8'));
const qs = {}; data.modes.forEach(m => m.questions.forEach(q => qs[q.id] = q));

function initial(spec) { const v = {}; spec.controls.forEach(c => v[c.k] = c.type === 'range' ? Number(c.value) : c.value); return v; }

const rows = [];
let initialOkCount = 0, noCompare = [], sorted = [];
for (const [id, spec] of Object.entries(S)) {
  const v0 = initial(spec);
  let initialOk = false, initMsg = '', initRead = null;
  try {
    const r = spec.board ? ctx.AQ_BOARD.result(ctx.AQ_BOARD.create(spec)) : spec.read(v0);
    initRead = r;
    initialOk = spec.board ? !!r.ok : !!spec.ok(v0, r);
    initMsg = spec.board ? spec.fail({}, r) : spec.fail(v0, r);
  } catch (e) { initMsg = 'ERR ' + e.message; }
  if (initialOk) initialOkCount++;
  if (!spec.board && !spec.compare) noCompare.push(id);
  const combos = spec.board ? (spec.board.solution || []).length : ctx.AQ_VERIFY ? null : null;
  const vr = ctx.AQ_VERIFY ? ctx.AQ_VERIFY.run(id, S, ctx.GLOSSARY_BY_ID) : null;
  const ans = qs[id] ? qs[id].answer : '';
  const leak = [];
  const msgs = [initMsg];
  // 失敗分析を全組合せで走査し、正解文字列を含むものを検出
  const vals = spec.controls.map(c => c.type === 'range'
    ? Array.from({ length: Math.round((c.max - c.min) / (c.step || 0.1)) + 1 }, (_, i) => +(c.min + i * (c.step || 0.1)).toFixed(4))
    : c.options.map((_, i) => i));
  if (!spec.board) {
    const walk = (i, cur) => {
      if (i === vals.length) {
        let r; try { r = spec.read(cur); } catch (e) { return; }
        let msg = ''; try { msg = spec.fail(cur, r) || ''; } catch (e) { msg = 'ERR'; }
        msgs.push(msg);
        return;
      }
      vals[i].forEach(x => { cur[spec.controls[i].k] = x; walk(i + 1, cur); });
    };
    walk(0, {});
  } else { msgs.push(spec.fail({}, initRead)); }
  const uniq = new Set(msgs);
  if (ans) uniq.forEach(m => { if (m && m.indexOf(ans) >= 0) leak.push(m.slice(0, 60)); });
  rows.push({
    id, tier: spec.tier, view: spec.view, board: !!spec.board ? 1 : 0,
    controls: spec.controls.length || (spec.board ? 1 : 0),
    cmp: spec.compare ? spec.compare.k + ':' + spec.compare.min : '-',
    initialOk: initialOk ? 1 : 0,
    combos: vr ? vr.combos : null,
    okSource: spec.ok ? String(spec.ok).replace(/\s+/g, ' ').slice(0, 120) : 'board',
    failUniq: uniq.size,
    failLeak: leak.length,
    loud: leak.slice(0, 1),
    initialMsg: initMsg.slice(0, 100),
    answer: ans
  });
}
const out = process.argv[2] || path.join(ROOT, 'tools', 'audit005.json');
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
console.log('questions', rows.length, 'initialOk', initialOkCount, 'noCompare', noCompare.join(','));
console.log('initialOk ids:', rows.filter(r => r.initialOk).map(r => r.id).join(','));
console.log('leak ids:', rows.filter(r => r.failLeak).map(r => r.id).join(','));
console.log('total combos sum:', rows.reduce((a, r) => a + (r.combos || 0), 0));
rows.forEach(r => console.log([r.id, r.tier, r.view, 'ctl=' + r.controls, 'cmp=' + r.cmp, 'init=' + r.initialOk, 'combos=' + r.combos, 'failVar=' + r.failUniq, 'leak=' + r.failLeak].join('\t')));
