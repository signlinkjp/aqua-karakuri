#!/usr/bin/env python3
"""No.005 の配布ZIPを作る（18MB以下・再現可能）。"""
import os, zipfile, hashlib, json

ROOT = '/workspace/work/aqua-karakuri-no005'
OUT = '/workspace/downloads/aqua-karakuri'

SOURCE_INCLUDE = [
    'NO001-STATUS.md', 'NO002-STATUS.md', 'NO003-STATUS.md', 'NO004-STATUS.md', 'NO005-STATUS.md',
    'README.md', 'WORK-INSTRUCTIONS.md', 'NOTICE',
    'package.json', 'package-lock.json', 'capacitor.config.json', 'actionlint.yaml',
    'test.js', 'no003-test.js', 'builder-test.js',
    'dist', 'ios', 'tests', 'tools', 'docs', '.github',
]
IOS_INCLUDE = ['ios', 'capacitor.config.json', 'package.json', 'package-lock.json', 'NOTICE', '.github/workflows/ios-testflight.yml']

SKIP_DIRS = {'.git', 'node_modules', '__pycache__'}

def add(zf, rel, skip_rel_dirs=()):
    full = os.path.join(ROOT, rel)
    if os.path.isdir(full):
        for dirpath, dirnames, filenames in os.walk(full):
            rel_dir = os.path.relpath(dirpath, ROOT)
            keep = []
            for d in sorted(dirnames):
                r = os.path.normpath(os.path.join(rel_dir, d)) if rel_dir != '.' else d
                if d in SKIP_DIRS or r in skip_rel_dirs:
                    continue
                keep.append(d)
            dirnames[:] = keep
            for f in sorted(filenames):
                p = os.path.join(dirpath, f)
                zf.write(p, os.path.relpath(p, ROOT))
    else:
        zf.write(full, rel)

def build(name, includes, skip_rel_dirs=()):
    path = os.path.join(OUT, name)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in includes:
            add(zf, rel, skip_rel_dirs)
    size = os.path.getsize(path)
    md5 = hashlib.md5(open(path, 'rb').read()).hexdigest()
    with zipfile.ZipFile(path) as zf:
        bad = zf.testzip()
        names = [i.filename for i in zf.infolist() if not i.filename.endswith('/')]
    return {'path': path, 'bytes': size, 'MB': round(size / 1024 / 1024, 2), 'md5': md5, 'files': len(names), 'zipTest': 'ok' if bad is None else 'BAD:' + str(bad), 'names': names}

src = build('AQUA-KARAKURI-No005-dev-source-20261208.zip', SOURCE_INCLUDE,
            skip_rel_dirs={'www', os.path.normpath('ios/App/App/public')})
ios = build('AQUA-KARAKURI-No005-ios-project-20261208.zip', IOS_INCLUDE)
checks = {}
for key, z in (('source', src), ('ios', ios)):
    n = z.pop('names')
    checks[key] = {
        'zip': z,
        'has_package_lock': 'package-lock.json' in n,
        'has_license_dist': 'dist/THIRD-PARTY-LICENSES.txt' in n,
        'has_license_ios': 'ios/App/App/THIRD-PARTY-LICENSES.txt' in n,
        'has_workflow': '.github/workflows/ios-testflight.yml' in n,
        'has_gate': 'dist/aqua-gate.js' in n,
        'has_public_index': 'ios/App/App/public/index.html' in n,
        'public_files': len([x for x in n if x.startswith('ios/App/App/public/')]),
        'has_www': any(x.startswith('www/') for x in n),
        'has_node_modules': any('node_modules' in x for x in n),
    }
print(json.dumps(checks, ensure_ascii=False, indent=1))
