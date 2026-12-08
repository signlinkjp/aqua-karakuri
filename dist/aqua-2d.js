/* AQUA KARAKURI No.004 — 2D図解（断面図・水流アニメーション）
 * 各関数は問題ごとの数値から SVG を組み立てる。共通の絵の使い回しではなく、
 * 装置の形・測定点・流れの向き・数値をその問題のものにする。
 */
(function () {
  const S = (inner, label) => '<svg viewBox="0 0 320 200" class="aq-svg" role="img" aria-label="' + (label || '装置の断面図') + '">' + inner + '</svg>';
  const txt = (x, y, s, cls, size) => '<text x="' + x + '" y="' + y + '" class="' + (cls || 'lbl') + '"' + (size ? ' font-size="' + size + '"' : '') + '>' + s + '</text>';
  const water = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="water-fill"/>';
  const surfaceLine = (x, y, w) => '<path d="' + wave(x, y, w) + '" class="surface-line"/>';
  const wave = (x, y, w) => {
    let d = 'M' + x + ' ' + y, n = Math.max(2, Math.round(w / 14));
    for (let i = 0; i < n; i++) {
      const x1 = x + (i + 0.5) * w / n, x2 = x + (i + 1) * w / n;
      d += ' Q' + x1 + ' ' + (y - 3) + ' ' + x2 + ' ' + y;
    }
    return d;
  };
  const arrow = (x1, y1, x2, y2, cls) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + (cls || 'flow-arrow') + '" marker-end="url(#ahead)"/>';
  const defs = '<defs><marker id="ahead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 Z" fill="#2fb7e6"/></marker>' +
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e7fbff"/><stop offset="1" stop-color="#bfe9f7"/></linearGradient>' +
    '<linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7fd4ef"/><stop offset="1" stop-color="#0b5f93"/></linearGradient>' +
    '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#dff6ff" stop-opacity=".2"/></linearGradient></defs>';
  const scene = (inner, label) => S(defs + '<rect x="0" y="0" width="320" height="200" rx="14" fill="url(#sky)"/>' + inner, label);

  const AQ2D = {};

  /* --- 容器くらべ（M01-Q02, M02-Q03, M05-Q02） --- */
  AQ2D.tanks2d = (spec, v, r) => {
    if (spec.id === 'M01-Q02' || spec.id === 'M05-Q02') {
      const wideA = spec.id === 'M05-Q02' ? [34, 74, 52][v.tank || 0] : (v.a === 1 ? 74 : 34);
      const names = spec.id === 'M05-Q02' ? ['A', 'B', 'C'] : ['A', 'B'];
      const widths = spec.id === 'M05-Q02' ? [40, 74, 56] : [wideA, wideA === 34 ? 74 : 34];
      const depth = Math.min(0.95, (v.h || v.d || 1) / 3);
      let inner = '';
      widths.forEach((w, i) => {
        const x = 26 + i * 96, top = 34, h = 120 * depth;
        inner += '<path d="M' + x + ' ' + top + ' v' + (126 - top) + ' h' + w + ' v-' + (126 - top) + '" class="glass"/>';
        inner += water(x + 1, 126 - h, w - 2, h) + surfaceLine(x + 1, 126 - h, w - 2);
        inner += txt(x + w / 2 - 4, 142, names[i] + '（' + (w / 2).toFixed(0) + '幅）', 'lbl-s');
        inner += '<circle cx="' + (x + w / 2) + '" cy="' + (126 - h * 0.55) + '" r="4" class="probe"/>';
        inner += txt(x + 3, 30, '深さ ' + (v.h || v.d || 1) + 'm', 'lbl-s');
      });
      inner += txt(160, 168, '水圧 ' + r.rows[1].value + ' kPa（どの容器も同じ）', 'lbl-b', 13);
      return scene(inner, '幅や形の違う容器の同じ深さの水圧');
    }
    // M02-Q03 左右同じ深さ
    const d = 30, left = v.side === 0 || v.side === '左の地点';
    return scene(
      '<rect x="0" y="52" width="320" height="148" fill="url(#deep)"/>' + surfaceLine(0, 52, 320) +
      '<path d="M0 52 L320 52" class="surface-line"/>' +
      '<circle cx="92" cy="120" r="6" class="probe' + (left ? ' on' : '') + '"/><circle cx="228" cy="120" r="6" class="probe' + (!left ? ' on' : '') + '"/>' +
      arrow(92, 112, 92, 96) + arrow(228, 112, 228, 96) +
      txt(70, 140, '左 ' + (left ? r.rows[1].value : '—') + ' kPa', left ? 'lbl-b' : 'lbl-s') +
      txt(206, 140, '右 ' + (!left ? r.rows[1].value : '—') + ' kPa', !left ? 'lbl-b' : 'lbl-s') +
      txt(10, 44, '水深 ' + d + 'm・左右同じ', 'lbl-b') +
      txt(160, 182, '同じ深さ → 同じ水圧', 'lbl', 12), '同じ水深の左右2地点の水圧');
  };

  /* --- 二股の水路（M01-Q06, M06-Q08） --- */
  AQ2D.branch2d = (spec, v, r) => {
    const l = v.l, rr = v.r, ql = 0.05 * l, qr = 0.05 * rr;
    const spd = q => Math.max(0.6, 3.2 - q * 2.4);
    return scene(
      '<path d="M40 40 h34 v28 q0 10 10 10 h144" class="pipe-body"/>' +
      '<path d="M74 78 h58 v52" class="pipe-body"/><path d="M74 78 h134 v52" class="pipe-body"/>' +
      '<path d="M42 40 h32" class="water-flow" style="animation-duration:' + spd(ql) + 's"/>' +
      '<path d="M76 80 v50" class="water-flow" style="animation-duration:' + spd(ql) + 's"/>' +
      '<path d="M76 80 h132 v50" class="water-flow" style="animation-duration:' + spd(qr) + 's"/>' +
      '<circle cx="76" cy="80" r="7" class="valve-knob"/><circle cx="146" cy="80" r="7" class="valve-knob"/>' +
      '<rect x="104" y="42" width="88" height="16" rx="8" class="meter"/><rect x="104" y="42" width="' + (88 * l / 100) + '" height="16" rx="8" class="meter-fill"/>' +
      txt(104, 74, '左の弁 ' + l + '%', 'lbl-s') + txt(167, 74, '右の弁 ' + rr + '%', 'lbl-s') +
      '<path d="M0 0" />' +
      txt(8, 142, '左 ' + ql.toFixed(2) + ' L/s', 'lbl-b') + txt(196, 142, '右 ' + qr.toFixed(2) + ' L/s', 'lbl-b') +
      arrow(110, 158, 150, 158) + txt(112, 176, '多い方へ水が流れる', 'lbl-s'), '二股の水路とバルブ');
  };

  /* --- 漏水（M01-Q10） --- */
  AQ2D.leak2d = (spec, v, r) => {
    const site = v.site, leakY = site === 1 ? 106 : 0;
    let leak = site === 1 ? '<path d="M160 116 q0 16 -8 26" class="leak-jet"/><circle cx="152" cy="146" r="3" class="drop"/>' : '';
    return scene(
      '<rect x="24" y="88" width="272" height="22" rx="11" class="pipe-body"/>' +
      '<path d="M26 99 h268" class="water-flow" style="animation-duration:2s"/>' +
      '<rect x="24" y="58" width="46" height="40" rx="8" class="meter"/><rect x="24" y="58" width="46" height="40" rx="8" class="meter-outline"/>' +
      txt(30, 76, '入口', 'lbl-s') + txt(30, 92, '12 L/分', 'lbl-b', 11) +
      '<rect x="250" y="58" width="46" height="40" rx="8" class="meter"/><rect x="250" y="58" width="46" height="40" rx="8" class="meter-outline"/>' +
      txt(256, 76, '出口', 'lbl-s') + txt(256, 92, '8 L/分', 'lbl-b', 11) +
      leak +
      '<path d="M' + (site === 1 ? 148 : site === 0 ? 40 : 268) + ' 84 l0 -18" class="pointer"/>' +
      txt(96, 42, '点検：' + ['入口', '中央の継ぎ目', '出口'][site], 'lbl') +
      txt(96, 152, '12 − 8 = 4 L/分が失われている', 'lbl-b', 12) +
      txt(96, 174, '予想：' + v.amount + ' L/分', 'lbl'), '流量計と漏水の模式図');
  };

  /* --- 深度経路（M02-Q05, M02-Q10, M07-Q08, M07-Q10） --- */
  AQ2D.route2d = (spec, v, r) => {
    const cands = spec.id === 'M02-Q05' ? [90, 70, 40] : spec.id === 'M02-Q10' ? [90, 75, 95] : spec.id === 'M07-Q08' ? [100, 250, 350] : [350, 450, 550];
    const sel = Number(v.d !== undefined ? v.d : v.route) || 0;
    const max = Math.max.apply(null, cands) * 1.15;
    const y = d => 32 + (d / max) * 132;
    const paths = cands.map((d, i) => {
      const x = 40 + i * 92, on = i === sel;
      return '<path d="M' + (x - 22) + ' 32 L' + (x - 12) + ' ' + y(d) + ' L' + (x + 12) + ' ' + y(d) + ' L' + (x + 22) + ' 32" class="route' + (on ? ' on' : '') + '"/>' +
        '<circle cx="' + x + '" cy="' + y(d) + '" r="' + (on ? 6 : 3.5) + '" class="probe' + (on ? ' on' : '') + '"/>' +
        txt(x - 20, 188, d + 'm', on ? 'lbl-b' : 'lbl-s');
    }).join('');
    const p = r.rows[1] ? r.rows[1].value : '';
    return scene('<rect x="0" y="26" width="320" height="150" fill="url(#deep)" opacity=".55"/>' + surfaceLine(0, 26, 320) +
      paths + txt(8, 22, '水深（下ほど深い）', 'lbl-s') + txt(8, 60, '選択：' + p + ' kPa', 'lbl-b', 12), '水深ごとの救助経路');
  };

  /* --- 淡水と海水（M02-Q06, M07-Q07） --- */
  AQ2D.density2d = (spec, v, r) => {
    const sea = v.water === '海水' || v.water === 1;
    const col = (x, dens, on, name) => '<path d="M' + x + ' 46 h104 v126 h-104 Z" class="glass"/>' + water(x + 1, 60, 102, 111) + surfaceLine(x + 1, 60, 102) +
      '<g class="salt' + (dens > 1000 ? ' on' : '') + '">' + [0, 1, 2, 3, 4, 5].map(i => '<circle cx="' + (x + 18 + (i * 23) % 84) + '" cy="' + (78 + i * 15) + '" r="2.4"/>').join('') + '</g>' +
      '<circle cx="' + (x + 52) + '" cy="120" r="' + (on ? 7 : 4) + '" class="probe' + (on ? ' on' : '') + '"/>' +
      txt(x + 6, 42, name + ' ' + dens + 'kg/m³', on ? 'lbl-b' : 'lbl-s');
    return scene(col(14, 1000, !sea, '淡水') + col(180, 1025, sea, '海水') +
      txt(20, 188, '同じ20mでの水圧：淡水 ' + aqP(20) + ' / 海水 ' + aqP(20, 1025) + ' kPa', 'lbl', 11), '淡水と海水の密度と水圧');
  };

  /* --- 圧力計算（M02-Q09, M05-Q10） --- */
  AQ2D.pressurecalc = (spec, v, r) => {
    const d = v.d || 1, depthPx = Math.min(120, 18 + d * (spec.id === 'M02-Q09' ? 1.1 : 18));
    const labels = spec.id === 'M02-Q09' ? ['ゲージ ' + (d * 10) + 'kPa', '絶対 ' + (d * 10 + 100) + 'kPa', '差圧 ' + (d * 10) + 'kPa'] : ['ゲージ圧', (1000 * 10 * d / 1000) + 'kPa', '大気圧を含まない'];
    return scene('<path d="M40 34 h240 M40 34 v132 M280 34 v132" class="glass"/>' + water(41, 36, 238, depthPx) + surfaceLine(41, 36, 238) +
      txt(46, 28, '水面', 'lbl-s') +
      [0, 1, 2, 3].map(i => arrow(70 + i * 66, 36 + depthPx - 6, 70 + i * 66, 36 + depthPx + 14 + i * 2)).join('') +
      '<path d="M286 36 v' + depthPx + '" class="dim"/><path d="M282 ' + (36 + depthPx) + ' h8" class="dim"/>' +
      txt(292, 46 + depthPx / 2, 'h=' + aqF(d, 1) + 'm', 'lbl-s') +
      '<rect x="40" y="152" width="240" height="40" rx="10" class="card-dim"/>' +
      txt(50, 168, labels[0], 'lbl-s') + txt(150, 168, labels[1], 'lbl-b', 12) + txt(50, 184, labels[2], 'lbl-s'), '水深と圧力の断面図');
  };

  /* --- 放物線（M03-Q04, Q05, Q06, Q08） --- */
  AQ2D.arc2d = (spec, v, r) => {
    const groundY = 170, x0 = 34;
    if (spec.id === 'M03-Q04' || spec.id === 'M03-Q05') {
      const angles = spec.id === 'M03-Q04' ? [30, 60, 90] : [30, 45, 60];
      const sel = spec.id === 'M03-Q04' ? angles[v.angle] : v.angle;
      const scale = 24;
      const arcPts = (th) => {
        const rad = th * Math.PI / 180, vx = 5 * Math.cos(rad), vy = 5 * Math.sin(rad);
        const tEnd = 2 * vy / AQUA_G, pts = [];
        for (let i = 0; i <= 22; i++) { const t = tEnd * i / 22; pts.push([x0 + vx * t * scale, groundY - (vy * t - 0.5 * AQUA_G * t * t) * scale]); }
        return pts;
      };
      let inner = '<rect x="0" y="' + groundY + '" width="320" height="' + (200 - groundY) + '" class="ground"/>';
      inner += '<path d="M26 ' + groundY + ' h12" class="pipe-body" stroke-width="6"/>';
      angles.forEach((a, i) => {
        const on = Math.abs(a - sel) <= 1.5;
        const pts = arcPts(a);
        inner += '<path d="' + pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + '" class="jet' + (on ? ' on' : '') + '"/>';
        const apex = Math.min.apply(null, pts.map(p => p[1]));
        inner += '<path d="M' + pts[10][0].toFixed(0) + ' ' + apex.toFixed(0) + ' v' + (groundY - apex).toFixed(0) + '" class="dim"/>';
        inner += txt(pts[10][0].toFixed(0) - 8, 22 + i * 0, '最高点 ' + aqApex(a, 5).toFixed(2) + 'm', on ? 'lbl-b' : 'lbl-s', 9);
        inner += txt(x0 + 6 + i * 96, 188, a + '°', on ? 'lbl-b' : 'lbl-s');
      });
      inner += txt(8, 22, spec.id === 'M03-Q04' ? '同じ速さ・角度くらべ' : '同じ飛距離の角度を探す', 'lbl-b', 11);
      return scene(inner, '噴水の軌道比較');
    }
    const H = 2;
    const outs = spec.id === 'M03-Q06' ? [0.5, 1.0] : [0.5, 1.0, 1.5];
    const sel = spec.id === 'M03-Q06' ? (v.out === 0 ? 0.5 : 1.0) : outs[v.out];
    let inner = '<rect x="0" y="' + groundY + '" width="320" height="' + (200 - groundY) + '" class="ground"/>';
    const tankTop = 62, tankBottom = groundY, tankX = 22, tankW = 44;
    inner += '<rect x="' + tankX + '" y="' + tankTop + '" width="' + tankW + '" height="' + (tankBottom - tankTop) + '" class="glass"/>';
    inner += water(tankX + 1, tankTop + 18, tankW - 2, tankBottom - tankTop - 18) + surfaceLine(tankX + 1, tankTop + 18, tankW - 2);
    inner += txt(tankX - 2, tankTop + 12, '水面2m', 'lbl-s');
    outs.forEach((o, i) => {
      const on = Math.abs(o - sel) < 1e-6;
      const y = tankBottom - o * 46, vx = aqV(H - o), t = Math.sqrt(2 * o / AQUA_G), rng = vx * t;
      const pts = [];
      for (let k = 0; k <= 20; k++) { const tt = t * k / 20; pts.push([tankX + tankW + vx * tt * 34, y + (0.5 * AQUA_G * tt * tt) * 46]); }
      inner += '<path d="' + pts.map((q, j) => (j ? 'L' : 'M') + q[0].toFixed(1) + ' ' + Math.min(groundY, q[1]).toFixed(1)).join(' ') + '" class="jet' + (on ? ' on' : '') + '"/>';
      inner += '<circle cx="' + (tankX + tankW) + '" cy="' + y + '" r="4" class="probe' + (on ? ' on' : '') + '"/>';
      inner += txt(tankX + tankW + 8, y - 7, o + 'm・' + vx.toFixed(1) + 'm/s', on ? 'lbl-b' : 'lbl-s', 9);
      inner += txt(tankX + tankW + 8, y + 5, '飛距離 ' + rng.toFixed(2) + 'm', on ? 'lbl' : 'lbl-s', 9);
    });
    inner += txt(8, 22, spec.id === 'M03-Q06' ? '出口の高さと噴出速度' : '水平噴射の到達距離（水面2m）', 'lbl-b', 11);
    return scene(inner, '出口の高さと噴流');
  };

  /* --- ダム収支（M04-Q02, Q05, Q06） --- */
  AQ2D.balance2d = (spec, v, r) => {
    const cap = spec.id === 'M04-Q05' ? 100 : 100, vol = spec.id === 'M04-Q02' ? 50 : spec.id === 'M04-Q05' ? Math.min(100, 90 + (3 - v.out) * 10) : 50;
    const level = Math.max(0.05, Math.min(1, vol / cap));
    const inflow = spec.id === 'M04-Q02' ? 20 : spec.id === 'M04-Q05' ? 3 : 12;
    return scene('<path d="M64 46 v126 M256 46 v126 M64 172 h192" class="dam-wall"/>' + water(65, 172 - 122 * level, 190, 122 * level) + surfaceLine(65, 172 - 122 * level, 190) +
      arrow(30, 62, 62, 62) + txt(6, 56, '流入 ' + inflow + 'L/s', 'lbl-s') +
      arrow(258, 100, 292, 100) + txt(258, 92, '放流 ' + (v.out !== undefined ? v.out : 0) + 'L/s', 'lbl-s') +
      '<rect x="272" y="60" width="12" height="112" rx="6" class="meter-outline"/><rect x="272" y="' + (172 - 112 * level) + '" width="12" height="' + (112 * level) + '" rx="6" class="meter-fill"/>' +
      txt(84, 40, '水量 ' + Math.round(vol) + ' / ' + cap + 'L', 'lbl-b', 12) +
      txt(84, 190, spec.id === 'M04-Q02' ? '入ると出るが同じなら水位は変わらない' : '残り容量と流入から放流を決める', 'lbl-s'), 'ダムの水量収支');
  };

  /* --- 2区間タイムライン（M04-Q09, Q10） --- */
  AQ2D.timeline2d = (spec, v, r) => {
    const start = spec.id === 'M04-Q09' ? 50 : 60, in1 = spec.id === 'M04-Q09' ? 6 : 5, in2 = spec.id === 'M04-Q09' ? 2 : 1;
    const l1 = start + (in1 - v.a) * 10, l2 = l1 + (in2 - v.b) * 10;
    const lo = 20, hi = 100, y = val => 40 + (hi - val) / (hi - lo) * 120;
    const pts = [[10, y(start)], [110, y(l1)], [210, y(l2)], [300, y(l2)]];
    return scene('<rect x="10" y="30" width="300" height="140" rx="10" class="chart-bg"/>' +
      '<path d="M10 ' + y(80) + ' H310" class="limit-line"/><path d="M10 ' + y(40) + ' H310" class="limit-line"/>' +
      txt(12, y(80) - 4, '上限80', 'lbl-s') + txt(12, y(40) - 4, '下限40', 'lbl-s') +
      '<path d="' + pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1].toFixed(1)).join(' ') + '" class="level-line"/>' +
      pts.slice(1).map(p => '<circle cx="' + p[0] + '" cy="' + p[1].toFixed(1) + '" r="4" class="probe on"/>').join('') +
      txt(12, 26, '前半 流入' + in1 + '・放流' + v.a, 'lbl-s') + txt(160, 26, '後半 流入' + in2 + '・放流' + v.b, 'lbl-s') +
      txt(232, y(l2) - 8, Math.round(l2) + 'L', 'lbl-b'), 'ダム水量の時間変化');
  };

  /* --- 発電案くらべ（M04-Q08） --- */
  AQ2D.power2d = (spec, v, r) => {
    const plans = [[3, 4], [2, 5], [1, 10]];
    return scene(plans.map(([h, q], i) => {
      const on = v.plan === i, x = 26 + i * 96, rel = h * q;
      return '<rect x="' + x + '" y="' + (150 - rel * 7) + '" width="64" height="' + (rel * 7) + '" rx="8" class="bar' + (on ? ' on' : '') + '"/>' +
        txt(x + 8, 40, h + 'm×' + q + 'L/s', 'lbl-s') + txt(x + 8, 58, '出力 ' + rel, on ? 'lbl-b' : 'lbl-s') +
        txt(x - 2, 186, '案' + (i + 1), 'lbl-s');
    }).join('') + txt(8, 22, '水頭×流量が大きいほど出力が大きい', 'lbl-b', 11), '3つの発電案の比較');
  };

  /* --- ペットボトルの穴（M05-Q01） --- */
  AQ2D.bottle2d = (spec, v, r) => {
    const holes = [2, 5, 8], sel = holes[v.hole];
    return scene('<path d="M120 26 h80 v18 h10 v128 h-100 V44 h10 Z" class="glass"/>' + water(122, 50, 76, 118) + surfaceLine(122, 50, 76) +
      holes.map((d, i) => {
        const y = 50 + 90 * (d / 10), on = d === sel;
        return '<circle cx="120" cy="' + y + '" r="' + (on ? 5 : 3) + '" class="hole' + (on ? ' on' : '') + '"/>' +
          '<path d="M118 ' + y + ' q-26 ' + (on ? 16 : 8) + ' -40 ' + (on ? 30 : 14) + '" class="leak-jet' + (on ? ' on' : '') + '"/>' +
          txt(206, y + 4, d + 'cm ' + (on ? r.rows[1].value + 'kPa' : ''), on ? 'lbl-b' : 'lbl-s');
      }).join('') + txt(20, 30, '水面', 'lbl-s') + surfaceLine(20, 34, 96), 'ペットボトルの3つの穴');
  };

  /* --- 3方向の圧力（M05-Q03） --- */
  AQ2D.directions2d = (spec, v, r) => {
    const dir = v.dir || 0;
    return scene('<rect x="0" y="40" width="320" height="160" fill="url(#deep)" opacity=".8"/>' + surfaceLine(0, 40, 320) +
      '<circle cx="160" cy="118" r="17" class="probe on"/>' +
      arrow(160, 118, dir === 0 ? 160 : dir === 1 ? 200 : 160, dir === 0 ? 78 : dir === 1 ? 118 : 158) +
      arrow(160, 118, dir === 0 ? 160 : dir === 1 ? 120 : 160, dir === 0 ? 158 : dir === 1 ? 118 : 78) +
      txt(184, 100, ['上向き', '横向き', '下向き'][dir], 'lbl-b') +
      txt(20, 106, r.rows[2].value + ' kPa', 'lbl-b', 16) +
      txt(20, 186, '同じ深さなら、向きを変えても同じ', 'lbl', 12), '3方向の圧力測定');
  };

  /* --- 毛細管（M05-Q07） --- */
  AQ2D.capillary2d = (spec, v, r) => {
    const rs = [0.2, 0.5, 1.0], sel = rs[v.r];
    return scene('<rect x="0" y="70" width="320" height="130" fill="url(#deep)" opacity=".65"/>' + surfaceLine(0, 70, 320) +
      rs.map((rr, i) => {
        const x = 52 + i * 84, w = 4 + i * 5, hgt = Math.min(86, 7.4 / rr * 6), on = rr === sel;
        return '<rect x="' + x + '" y="' + (70 - hgt) + '" width="' + w + '" height="' + (hgt + 40) + '" class="tube' + (on ? ' on' : '') + '"/>' +
          '<rect x="' + (x + 1) + '" y="' + (70 - hgt + 3) + '" width="' + (w - 2) + '" height="' + (hgt + 36) + '" class="tube-water"/>' +
          txt(x - 6, 60 - hgt, (7.4 / rr).toFixed(1) + 'cm', on ? 'lbl-b' : 'lbl-s') +
          txt(x - 4, 190, rr.toFixed(1) + 'mm', on ? 'lbl-b' : 'lbl-s');
      }).join(''), '細い管ほど水が高く上がる');
  };

  /* --- 管の長さ（M06-Q05） --- */
  AQ2D.pipecalc2d = (spec, v, r) => {
    const lens = [2, 5, 8], sel = lens[v.len];
    return scene('<rect x="18" y="46" width="46" height="70" rx="8" class="glass"/>' + water(19, 66, 44, 49) + surfaceLine(19, 66, 44) +
      lens.map((L, i) => {
        const y = 66 + i * 30, on = L === sel, q = 3 / (1 + 0.15 * L);
        return '<path d="M64 96 q' + (L * 5) + ' -' + (i + 1) * 4 + ' ' + (28 + L * 18) + ' ' + (y - 96) + '" class="pipe-body"/>' +
          '<path d="M66 96 q' + (L * 5) + ' -' + (i + 1) * 4 + ' ' + (26 + L * 18) + ' ' + (y - 96) + '" class="water-flow" style="animation-duration:' + Math.max(0.8, 3 - q) + 's"/>' +
          txt(96 + L * 12, y - 8, L + 'm → ' + q.toFixed(2) + 'L/s', on ? 'lbl-b' : 'lbl-s');
      }).join(''), '管の長さと流量');
  };

  /* --- 山越え経路（M06-Q06） --- */
  AQ2D.hillroute2d = (spec, v, r) => {
    const over = v.route === 0;
    return scene('<path d="M0 150 Q110 24 210 150" class="hill"/>' + water(0, 96, 60, 54) + surfaceLine(0, 96, 60) +
      '<path d="M20 150 v-54 M200 150 v-16" class="glass"/>' +
      (over
        ? '<path d="M40 96 V38 Q120 12 210 38 V132" class="pipe-body"/><path d="M40 96 V38 Q120 12 210 38 V132" class="water-flow stop"/>' + txt(120, 20, '空気が残り、水柱が届かない', 'lbl-b', 11)
        : '<path d="M40 140 q80 40 170 6 v-30" class="pipe-body"/><path d="M40 140 q80 40 170 6 v-30" class="water-flow"/>' + txt(90, 176, '山を避けた連続経路', 'lbl-b', 11)) +
      txt(6, 88, '水面2m', 'lbl-s') + txt(214, 122, '出口1m', 'lbl-s') + txt(120, 44, '山3m', 'lbl-s'), '山を越える水路と山を避ける水路');
  };

  /* --- ポンプ（M06-Q09） --- */
  AQ2D.pump2d = (spec, v, r) => {
    const lift = Math.min(100, v.head / 6 * 100);
    return scene('<rect x="20" y="112" width="70" height="52" class="glass"/>' + water(21, 122, 68, 41) + surfaceLine(21, 122, 68) +
      '<rect x="228" y="44" width="70" height="60" class="glass"/>' + water(229, 56, 68, 47) + surfaceLine(229, 56, 68) +
      '<circle cx="130" cy="140" r="16" class="pump"/><path d="M130 124 V56 H226" class="pipe-body"/><path d="M130 124 V56 H226" class="water-flow"/>' +
      txt(24, 108, '水面1m', 'lbl-s') + txt(232, 38, '受け4m', 'lbl-s') + txt(96, 176, 'ポンプ水頭 ' + v.head + 'm', 'lbl-b') +
      '<rect x="20" y="176" width="280" height="10" class="meter-outline"/><rect x="20" y="176" width="' + (280 * lift / 100) + '" height="10" class="meter-fill"/>' +
      txt(20, 198, '必要 3m＋損失1.2m＝4.2m', 'lbl-s'), '高台へのポンプ送水');
  };

  /* --- 光の減衰（M07-Q03） --- */
  AQ2D.light2d = (spec, v, r) => {
    const d = v.d || 0, dark = Math.min(0.92, d / 220);
    return scene('<rect x="0" y="30" width="320" height="170" fill="url(#deep)"/>' +
      '<rect x="0" y="30" width="320" height="170" fill="#04223a" opacity="' + dark + '"/>' +
      [0, 1, 2, 3].map(i => '<path d="M' + (60 + i * 60) + ' 30 l-26 150" class="sun-ray" opacity="' + Math.max(0.05, 0.8 - d / 260) + '"/>').join('') +
      surfaceLine(0, 30, 320) +
      '<path d="M292 30 v' + (30 + d * 0.7) + '" class="dim"/><circle cx="292" cy="' + (30 + d * 0.7) + '" r="6" class="probe on"/>' +
      txt(10, 22, '表層の光 100%', 'lbl-s') + txt(20, 176, '深度' + d + 'm：光 ' + (100 * Math.exp(-0.04 * d)).toFixed(1) + '%', 'lbl-b', 14), '深さと光の強さ');
  };

  /* --- 海流とベクトル（M07-Q06, Q09） --- */
  AQ2D.current2d = (spec, v, r) => {
    if (spec.id === 'M07-Q09') {
      const x = 160 + v.v * 22;
      return scene('<rect x="0" y="40" width="320" height="160" fill="url(#deep)" opacity=".75"/>' + surfaceLine(0, 40, 320) +
        [0, 1, 2, 3].map(i => arrow(20 + i * 30, 60 + i * 30, 60 + i * 30, 60 + i * 30)).join('') +
        arrow(160, 130, 160 + 2 * 22, 130) + txt(160 + 22, 122, '海流 +2', 'lbl-s') +
        arrow(160, 150, x, 150, 'flow-arrow alt') + txt(Math.min(230, x + 6), 168, '機体 ' + v.v, 'lbl-s') +
        '<circle cx="160" cy="130" r="10" class="probe on"/>' + txt(20, 186, '海底から見た速さ：' + (v.v + 2).toFixed(1) + ' m/s', 'lbl-b'), '海流と機体速度のベクトル');
    }
    return scene('<rect x="0" y="40" width="320" height="160" fill="url(#deep)" opacity=".75"/>' + surfaceLine(0, 40, 320) +
      [0, 1, 2, 3, 4].map(i => arrow(10, 70 + i * 26, 60, 70 + i * 26)).join('') +
      '<circle cx="' + (40 + 24 * Math.min(10, v.t)) + '" cy="140" r="7" class="probe on"/>' +
      '<path d="M40 140 h' + (24 * Math.min(10, v.t)) + '" class="dim"/>' +
      txt(20, 60, '海流 2m/s →', 'lbl-s') + txt(20, 186, '流された距離 ' + (2 * Math.min(10, v.t)) + 'm（' + v.t + '秒）', 'lbl-b'), '海流に流されるプランクトン');
  };
  AQ2D.arc2d.id = 'arc2d';

  window.AQUA_2D = AQ2D;
})();
