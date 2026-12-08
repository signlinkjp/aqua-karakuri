// App Store Connect API を「読み取り専用」で照会する（作成・変更・削除はしない）
// 目的: jp.signlink.AquaKarakuri / AQUA KARAKURI の既存登録の有無を確認する。
const crypto = require('crypto');
const fs = require('fs');

// 認証情報は環境変数から読む（リポジトリに残さない）
const KEY_ID = process.env.ASC_KEY_ID;
const ISSUER = process.env.ASC_ISSUER_ID;
const KEY_PATH = process.env.ASC_KEY_PATH;
if (!KEY_ID || !ISSUER || !KEY_PATH) { console.error('ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_PATH を設定してください'); process.exit(1); }
const KEY = fs.readFileSync(KEY_PATH, 'utf8');

function b64u(buf) { return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: KEY_ID, typ: 'JWT' };
  const payload = { iss: ISSUER, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' };
  const input = b64u(JSON.stringify(header)) + '.' + b64u(JSON.stringify(payload));
  const sig = crypto.createSign('SHA256').update(input).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return input + '.' + b64u(sig);
}

async function get(path) {
  const res = await fetch('https://api.appstoreconnect.apple.com' + path, { headers: { Authorization: 'Bearer ' + jwt() } });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { }
  return { path, status: res.status, body: json || text.slice(0, 300) };
}

(async () => {
  const out = {};
  const calls = [
    ['/v1/bundleIds?filter%5Bidentifier%5D=jp.signlink.AquaKarakuri&limit=200', 'bundleIds:exact'],
    ['/v1/bundleIds?filter%5Bidentifier%5D=jp.signlink.*&limit=200', 'bundleIds:signlink'],
    ['/v1/bundleIds?limit=200', 'bundleIds:all'],
    ['/v1/apps?filter%5BbundleId%5D=jp.signlink.AquaKarakuri&limit=200', 'apps:bundleId'],
    ['/v1/apps?filter%5Bname%5D=AQUA%20KARAKURI&limit=200', 'apps:name-en'],
    ['/v1/apps?limit=200', 'apps:all'],
    ['/v1/certificates?limit=200', 'certificates'],
    ['/v1/profiles?limit=200', 'profiles'],
  ];
  for (const [p, k] of calls) {
    const r = await get(p);
    out[k] = { status: r.status, count: r.body && r.body.data ? r.body.data.length : null, error: r.body && r.body.errors ? r.body.errors.map(e => e.title + ': ' + e.detail) : undefined };
    fs.writeFileSync('/workspace/work/aqua-karakuri-no005/tools/asc-' + k.replace(':', '-') + '.json', JSON.stringify(r.body, null, 1));
    if (k === 'bundleIds:all') out[k].ids = (r.body.data || []).map(b => b.attributes.identifier + ' (' + b.attributes.name + ')');
    if (k === 'apps:all') out[k].apps = (r.body.data || []).map(a => a.attributes.name + ' / ' + a.attributes.bundleId + ' / ' + a.attributes.sku);
    if (k === 'certificates') out[k].certs = (r.body.data || []).map(c => c.attributes.certificateType + ' ' + c.attributes.displayName + ' exp=' + c.attributes.expirationDate);
    if (k === 'profiles') out[k].profs = (r.body.data || []).map(c => c.attributes.name + ' [' + c.attributes.profileType + '] ' + c.attributes.profileState);
  }
  console.log(JSON.stringify(out, null, 1));
})();
