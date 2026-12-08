// Builds www/ from dist/ for Capacitor (iOS).
// The web app is a set of plain scripts (no bundler), so www is a byte-for-byte copy.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const www = path.join(root, 'www');

fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(dist, www, { recursive: true });

const must = ['index.html', 'app.js', 'aqua-specs.js', 'aqua-gate.js', 'aqua-3d.js', 'aqua-lab.js', 'vendor/three.min.js', 'questions.json', 'icon-1024.png', 'manifest.webmanifest', 'privacy.html', 'THIRD-PARTY-LICENSES.txt'];
for (const f of must) {
  if (!fs.existsSync(path.join(www, f))) throw new Error('www に ' + f + ' がない');
}
const files = fs.readdirSync(www, { recursive: true }).filter(f => fs.statSync(path.join(www, f)).isFile());
const bytes = files.reduce((n, f) => n + fs.statSync(path.join(www, f)).size, 0);
console.log(`Built www/ for AQUA KARAKURI — ${files.length} files, ${(bytes / 1024).toFixed(2)} KB`);
