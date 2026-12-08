// No.005 軽量化の前後比較（No.004 の配布ZIP vs 現在の dist / www / ZIP）
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const PythonShell = null;
const ROOT = '/workspace/work/aqua-karakuri-no005';

// ZIP のエントリ一覧を python で取る
const { execFileSync } = require('child_process');
function zipEntries(zip) {
  const out = execFileSync('python3', ['-c', `
import zipfile, json, sys
z = zipfile.ZipFile(sys.argv[1])
print(json.dumps([{ "name": i.filename, "size": i.file_size } for i in z.infolist()]))
`, zip], { maxBuffer: 20 * 1024 * 1024 }).toString();
  return JSON.parse(out);
}
const before = zipEntries('/workspace/downloads/aqua-karakuri/AQUA-KARAKURI-No004-dev-source-20261208.zip');
const distBefore = before.filter(e => e.name.startsWith('dist/') && !e.name.endsWith('/')).map(e => ({ name: e.name.slice(5), size: e.size }));
const wwwBefore = before.filter(e => e.name.startsWith('www/') && !e.name.endsWith('/'));

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, base + e.name + '/'));
    else out.push({ name: base + e.name, size: fs.statSync(p).size });
  }
  return out;
}
const distAfter = walk(path.join(ROOT, 'dist'));
const wwwAfter = walk(path.join(ROOT, 'www'));
const sum = a => a.reduce((n, e) => n + e.size, 0);
const bmap = new Map(distBefore.map(e => [e.name, e.size]));
const amap = new Map(distAfter.map(e => [e.name, e.size]));
const removed = distBefore.filter(e => !amap.has(e.name));
const added = distAfter.filter(e => !bmap.has(e.name));
const changed = distAfter.filter(e => bmap.has(e.name) && bmap.get(e.name) !== e.size)
  .map(e => ({ name: e.name, before: bmap.get(e.name), after: e.size, delta: e.size - bmap.get(e.name) }));
const report = {
  generatedAt: new Date().toISOString(),
  dist: { beforeBytes: sum(distBefore), beforeFiles: distBefore.length, afterBytes: sum(distAfter), afterFiles: distAfter.length, savedBytes: sum(distBefore) - sum(distAfter), savedPercent: Number(((1 - sum(distAfter) / sum(distBefore)) * 100).toFixed(1)) },
  www: { beforeBytes: sum(wwwBefore), afterBytes: sum(wwwAfter), savedBytes: sum(wwwBefore) - sum(wwwAfter) },
  removed, added, changed: changed.sort((a, b) => a.delta - b.delta),
  note: 'PNG は可逆再圧縮（画素は完全一致を確認）。未使用ファイルは docs/ へ移動または削除（ソースには残す）。'
};
fs.writeFileSync('/workspace/downloads/aqua-karakuri/no005-lightening.json', JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
