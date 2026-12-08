const fs = require('fs'), vm = require('vm');
const ctx = { console }; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['dist/aqua-specs.js', 'dist/aqua-board.js', 'dist/aqua-verify.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
vm.runInContext('globalThis.AQUA_SPECS=AQUA_SPECS;', ctx);
const res = ctx.AQ_VERIFY.runAll(ctx.AQUA_SPECS, null);
let bad = 0;
for (const r of res) { if (!r.ok) { bad++; console.log('FAIL', r.id, r.issues.join(' | ')); } else console.log('ok', r.id, r.view, r.scene, 'initialOk', r.initialOk); }
console.log('total', res.length, 'bad', bad);
