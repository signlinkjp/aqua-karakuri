/* AQUA KARAKURI No.005 — 70問それぞれの仕掛け・物理・判定・失敗分析・解説。
 *
 * 1問 = 1つの装置。controls はその装置のレバー、read() は測った値、
 * ok() は「条件がそろったか」、fail() は操作した内容に応じた見直し点。
 * 数値はすべてこのファイルの中で計算する（表示用の固定文字列にしない）。
 * 単位は SI。ゲージ圧は kPa、長さは m、流量は L/s。
 */
const AQUA_G = 9.81;
const AQ_R = (k, label, min, max, step, value, unit) => ({ k, type: 'range', label, min, max, step, value, unit: unit || '' });
const AQ_S = (k, label, options, value) => ({ k, type: 'select', label, options, value });
const aqP = (h, rho) => (rho || 1000) * AQUA_G * Math.max(0, h) / 1000;   // kPa（ゲージ圧）
const aqV = h => Math.sqrt(2 * AQUA_G * Math.max(0, h));                  // m/s（理想噴出）
const aqF = (n, d) => {
  if (!isFinite(n)) return '—';
  const x = Number(n).toFixed(d === undefined ? 1 : d);
  return x.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
};
const aqRange = (v, theta, v0, y0) => {              // 放物線（空気抵抗なし）
  const rad = theta * Math.PI / 180;
  const vy = v0 * Math.sin(rad), vx = v0 * Math.cos(rad);
  return vy + Math.sqrt(vy * vy + 2 * AQUA_G * Math.max(0, y0)) > 0
    ? vx * (vy + Math.sqrt(vy * vy + 2 * AQUA_G * Math.max(0, y0))) / AQUA_G
    : 0;
};
const aqApex = (theta, v0) => Math.pow(v0 * Math.sin(theta * Math.PI / 180), 2) / (2 * AQUA_G);

const AQUA_SPECS = {

/* ================= M01 からくり研究所 ================= */
'M01-Q01': {
  view: '3D', scene: 'wheel', tier: '初級',
  apparatus: '水位タンクと水車',
  goal: '水面を動かして、水車の回転を最初（1.0m）の1.5倍以上にしよう。',
  controls: [AQ_R('h', 'タンクの水面', 0.8, 5, 0.1, 1, 'm')],
  stage: { outlet: 0.5 },
  fixed: '出口の高さ 0.5m・バルブ開度 固定',
  read: v => {
    const dh = v.h - 0.5, speed = aqV(dh), rpm = speed * 60 / (2 * Math.PI * 0.6) * 0.35;
    const rows = [
      { label: '水面の高さ', value: aqF(v.h, 1), unit: 'm' },
      { label: '出口との高低差（水頭）', value: aqF(dh, 2), unit: 'm' },
      { label: '噴き出す速さ', value: aqF(speed, 2), unit: 'm/s' },
      { label: '水車の回転', value: aqF(rpm, 0), unit: 'rpm' }
    ];
    return { rows, metric: speed, unit: 'm/s', tone: speed >= 4.7 ? 'ok' : speed > 3.2 ? 'warn' : 'bad', note: speed >= 4.7 ? '目標の回転に届きました。' : 'まだ目標の速さに届いていません。' };
  },
  ok: v => v.h >= 1.6,
  fail: v => v.h <= 0.55 ? '水面が出口（0.5m）と同じか下なので、水が流れ出しません。まず出口より上へ。'
    : v.h < 1 ? '最初の1.0mより低くしたので、水頭が減って回転は遅くなります。'
      : '水面' + aqF(v.h, 1) + 'mでは水頭が' + aqF(v.h - 0.5, 2) + 'mにとどまり、水車に当たる水がまだ遅いままです。水面をもう少し上げて、回転がどう変わるか見ましょう。',
  win: v => '水頭 Δh = ' + aqF(v.h - 0.5, 2) + 'm、噴出速度 v = √(2gΔh) = ' + aqF(aqV(v.h - 0.5), 2) + ' m/s。水車に当たる水の速さが増え、回転が上がりました。',
  hints: ['水車を回すのは、水車に当たる水の「速さ」です。速さは何で決まるでしょう？', '出口の高さは0.5mで固定。水面との高低差（水頭）が大きいほど、噴き出す水は速くなります。', '目標は約4.7m/s。Δh = v²/(2g) ≒ 1.1m なので、水面を1.6m以上にします。'],
  terms: ['head', 'wheel', 'jet'], compare: { k: 'h', min: 2 }
},
'M01-Q02': {
  view: '2D', scene: 'tanks2d', tier: '初級',
  apparatus: '幅の違う2つの開放タンク',
  goal: '形の違う2つのタンクを、同じ深さで測って比べよう。',
  controls: [AQ_S('a', 'タンクAの幅', ['細い', '広い'], 0), AQ_R('h', '測る深さ', 0.5, 3, 0.5, 1, 'm')],
  fixed: '水面の高さ 同じ・水は淡水',
  read: v => {
    const p = aqP(v.h);
    return {
      rows: [{ label: '深さ', value: aqF(v.h, 1), unit: 'm' }, { label: 'Aの水圧', value: aqF(p), unit: 'kPa' }, { label: 'Bの水圧（形はAと逆）', value: aqF(p), unit: 'kPa' }],
      metric: p, unit: 'kPa', tone: 'ok', note: '同じ深さなら、AとBの圧力計は同じ値を指しています。'
    };
  },
  ok: v => v.a !== undefined && v.h >= 1.5,
  fail: v => 'まだ浅い場所だけで比べています。もっと深い所まで測って、AとBの圧力計を並べて読みましょう。',
  win: v => 'P = ρgh = 1000×9.81×' + aqF(v.h, 1) + ' ÷ 1000 = ' + aqF(aqP(v.h)) + ' kPa。容器の幅は式に入りません。だから形が違っても、同じ深さの水圧は同じです。',
  hints: ['水圧の式 P = ρgh に出てくるのは、密度・重力・深さの3つだけです。', 'タンクの「幅」や「水の量」は式に入りません。', '深さ1.5m以上で、細い側と広い側の圧力計が同じ値を指すことを確かめましょう。'],
  terms: ['pressure', 'depth', 'tank'], compare: { k: 'h', min: 2 }
},
'M01-Q03': {
  view: '3D', scene: 'bucket', tier: '初級',
  apparatus: '開度を変えられるバルブと集水バケツ',
  goal: '4秒でバケツに8L以上ためよう（水位と管の太さは固定）。',
  controls: [AQ_R('open', 'バルブの開度', 0, 100, 5, 20, '%')],
  fixed: '水位 1.5m・管の太さ 同じ・集める時間 4秒',
  read: v => {
    const q = 0.06 * v.open, total = q * 4;
    return {
      rows: [{ label: '流量', value: aqF(q, 2), unit: 'L/s' }, { label: '4秒でたまる量', value: aqF(total, 1), unit: 'L' }, { label: 'バケツの容量', value: '12', unit: 'L' }],
      metric: total, unit: 'L', tone: total >= 8 ? 'ok' : total > 4 ? 'warn' : 'bad', note: total >= 8 ? '8Lを超えました。' : 'まだ8Lに届きません。'
    };
  },
  ok: v => 0.06 * v.open * 4 >= 8,
  fail: v => v.open === 0 ? 'バルブが閉じたままなので、水は1滴も流れません。'
    : '開度' + v.open + '%では4秒で' + aqF(0.06 * v.open * 4, 1) + 'L。あと' + aqF(8 - 0.06 * v.open * 4, 1) + 'L足りません。開度を上げましょう。',
  win: v => '同じ水位なら、バルブを開くほど流路が広がり流量が増えます。開度' + v.open + '%で ' + aqF(0.06 * v.open, 2) + ' L/s、4秒で' + aqF(0.06 * v.open * 4, 1) + 'L。実際の管では損失があるため、この比例は教材用の近似です。',
  hints: ['ためた量 = 流量 × 時間。時間は4秒で固定です。', '水位と管の太さが同じなら、流量を決めるのはバルブの開き具合です。', '8L ÷ 4秒 = 2L/s 必要。開度はおよそ35%以上です。'],
  terms: ['valve', 'flow', 'tank'], compare: { k: 'open', min: 2 }
},
'M01-Q04': {
  view: '3D', scene: 'piston', tier: '中級',
  apparatus: '面積の違う2つのピストン',
  goal: '40Nの荷物を持ち上げよう（小ピストン2cm²・大ピストン8cm²）。',
  controls: [AQ_R('f', '小ピストンを押す力', 0, 30, 1, 5, 'N')],
  fixed: '小 2cm²・大 8cm²・水は非圧縮として扱う',
  read: v => {
    const out = v.f * 4, p = v.f / 2e-4;
    return {
      rows: [{ label: '伝わる圧力', value: aqF(p / 1000, 1), unit: 'kPa' }, { label: '大きな側の力', value: aqF(out, 0), unit: 'N' }, { label: '荷物の重さ', value: '40', unit: 'N' }, { label: '大きな側の移動', value: aqF(2 / 4 * 1, 2), unit: 'cm（小を2cm押したとき）' }],
      metric: out, unit: 'N', tone: out >= 40 ? 'ok' : out > 25 ? 'warn' : 'bad', note: out >= 40 ? '荷物が持ち上がります。' : '力が足りません。'
    };
  },
  ok: v => v.f * 4 >= 40,
  fail: v => '出力は' + aqF(v.f * 4, 0) + 'Nで、荷物の重さに届きません。面積が4倍の側では力が4倍になるかわりに、押す力そのものが小さすぎます。小ピストンを押す力をもっと大きくして、大きな側が荷物を持ち上げるか確かめましょう。',
  win: v => 'パスカルの原理：圧力 p = F₁/A₁ = ' + aqF(v.f / 2e-4 / 1000, 1) + ' kPa がそのまま伝わり、F₂ = p×A₂ = ' + aqF(v.f * 4, 0) + 'N。力は4倍になりますが、そのぶん大きな側は1/4の距離しか動きません（仕事は同じ）。',
  hints: ['押した力は、面積で割った「圧力」として水全体に伝わります。', '面積が4倍の側には、同じ圧力で4倍の力がかかります。', '40N ÷ 4 = 10N。小ピストンを10N以上で押しましょう。'],
  terms: ['piston', 'pressure', 'area'], compare: { k: 'f', min: 2 }
},
'M01-Q05': {
  view: '3D', scene: 'hilltank', tier: '中級',
  apparatus: '高台の花畑へつながるタンク',
  goal: 'ポンプなしで、3mの花畑の出口へ続けて水を送ろう。',
  controls: [AQ_R('h', 'タンクの水面', 1, 6, 0.1, 2, 'm')],
  fixed: '花畑の出口 3m・管は接続済み',
  read: v => {
    const head = v.h - 3;
    return {
      rows: [{ label: '水面', value: aqF(v.h, 1), unit: 'm' }, { label: '花畑の出口', value: '3', unit: 'm' }, { label: '重力で使える水頭', value: aqF(head, 2), unit: 'm' }],
      metric: head, unit: 'm', tone: head > 0 ? 'ok' : head > -0.5 ? 'warn' : 'bad', note: head > 0 ? '水は自力で流れます。' : '水面が出口より低く、流れが止まります。'
    };
  },
  ok: v => v.h > 3.05,
  fail: v => v.h <= 3 ? '水面' + aqF(v.h, 1) + 'mは花畑の出口3mより' + aqF(3 - v.h, 1) + 'm低いので、重力だけでは流れません（水は高い方から低い方へ流れます）。'
    : 'あとわずかで出口との高低差がプラスになります。水面をもう少し上げて、流れが出るか確かめましょう。',
  win: v => '水面' + aqF(v.h, 1) + 'm − 出口3.0m = 水頭' + aqF(v.h - 3, 2) + 'm。この高低差が圧力差になり、ポンプなしでも流れ続けます。',
  hints: ['ポンプがないとき、水を動かすのは「高い所から低い所へ」の差だけです。', '花畑の出口は3m。供給する水面がそれより高くないと流れません。', '水面を3mより上（3.1m以上）に上げてみましょう。'],
  terms: ['head', 'gravity', 'tank'], compare: { k: 'h', min: 2 }
},
'M01-Q06': {
  view: '2D', scene: 'branch2d', tier: '中級',
  apparatus: '同じ形の二股の水路',
  goal: '左を全開、右を半分に絞って、流量の違いを確かめよう。',
  controls: [AQ_R('l', '左のバルブ', 0, 100, 5, 50, '%'), AQ_R('r', '右のバルブ', 0, 100, 5, 50, '%')],
  fixed: '出口の高さと管の形は左右同じ',
  read: v => {
    const ql = 0.05 * v.l, qr = 0.05 * v.r;
    return {
      rows: [{ label: '左の流量', value: aqF(ql, 2), unit: 'L/s' }, { label: '右の流量', value: aqF(qr, 2), unit: 'L/s' }, { label: '差', value: aqF(ql - qr, 2), unit: 'L/s' }],
      metric: ql - qr, unit: 'L/s', tone: ql > qr + 0.2 ? 'ok' : ql < qr - 0.2 ? 'warn' : '', note: ql === qr ? '今は左右同じ流量です。' : '流量が多いのは' + (ql > qr ? '左' : '右') + 'です。'
    };
  },
  ok: v => v.l >= 90 && v.r <= 60 && v.l > v.r,
  fail: v => v.l === v.r ? '左右同じ開度なので、同じ流量のままです。片方だけ絞って比べましょう。'
    : (v.l > v.r ? '左が多いのは合っていますが、開き方がまだ問題の条件に合っていません。左をもっと開き、右を絞って、流量の差を読み比べましょう。'
      : '右の方が多く流れています。絞るのは右側です。'),
  win: v => '同じ水頭・同じ形の管なら、流れにくさ（抵抗）が小さい側に多く流れます。左' + v.l + '%で' + aqF(0.05 * v.l, 2) + ' L/s、右' + v.r + '%で' + aqF(0.05 * v.r, 2) + ' L/s。',
  hints: ['2本の出口の高さは同じ。違うのはバルブの開きだけです。', 'バルブは流れにくさ（抵抗）を変える部品。開くほど抵抗が減ります。', '左を100%、右を50%前後にすると差がはっきりします。'],
  terms: ['branch', 'valve', 'resistance'], compare: { k: 'r', min: 2 }
},
'M01-Q07': {
  view: '3D', scene: 'utube', tier: '中級',
  apparatus: '左右がつながったU字管',
  goal: '左右の水位を変えてから弁を開き、水面が近づくのを観察しよう。',
  controls: [AQ_R('l', '左の水面', 0, 100, 5, 70, 'cm'), AQ_R('r', '右の水面', 0, 100, 5, 30, 'cm'), AQ_S('open', '連通弁', ['閉', '開'], 0)],
  fixed: '同じ液体・両端は大気開放',
  read: v => {
    const mean = (v.l + v.r) / 2, open = v.open === '開' || v.open === 1;
    const l = open ? mean : v.l, r = open ? mean : v.r;
    return {
      rows: [{ label: '左の水面', value: aqF(l, 0), unit: 'cm' }, { label: '右の水面', value: aqF(r, 0), unit: 'cm' }, { label: '左右差', value: aqF(Math.abs(l - r), 0), unit: 'cm' }],
      metric: Math.abs(l - r), unit: 'cm', tone: open ? 'ok' : '', note: open ? '弁を開くと、高い側から低い側へ流れて同じ高さになります。' : '弁が閉じているので、水位はそのままです。'
    };
  },
  ok: v => (v.open === '開' || v.open === 1) && Math.abs(v.l - v.r) >= 15,
  fail: v => (v.open !== '開' && v.open !== 1) ? '連通弁が閉じたままです。閉じている間は water が行き来できず、水位は変わりません。'
    : '左右の差が' + aqF(Math.abs(v.l - v.r), 0) + 'cmでは小さすぎます。もっと大きく差をつけてから弁を開き、水面が近づくか見ましょう。',
  win: v => '連通した静止液体は、同じ液・同じ圧力（大気開放）なら水面が一致します。左' + v.l + 'cm・右' + v.r + 'cm → 平衡水位' + aqF((v.l + v.r) / 2, 0) + 'cm。',
  hints: ['U字管の左右は下でつながっています。', '弁を閉じている間は別々の容器、開くと1つの容器になります。', '左右差を15cm以上にしてから「開」にしましょう。'],
  terms: ['utube', 'surface', 'pressure'], compare: { k: 'l', min: 2 }
},
'M01-Q08': {
  view: '3D', scene: 'siphon', tier: '上級',
  apparatus: '山を越えるサイフォンの管',
  goal: 'ポンプなしで、3mの水面から1mの出口へ水を流し続けよう。',
  controls: [AQ_S('fill', '管の中', ['空気が残る', '水で満たした'], 0), AQ_S('seal', 'つなぎ目', ['空気が入る', '空気が入らない'], 0), AQ_R('out', '出口の高さ', 0, 4, 0.5, 3, 'm')],
  fixed: '水面3m・管の頂点4m',
  read: v => {
    const running = (v.fill === 1 || v.fill === '水で満たした') && (v.seal === 1 || v.seal === '空気が入らない') && v.out < 3;
    return {
      rows: [{ label: '管の頂点', value: '4', unit: 'm' }, { label: '出口', value: aqF(v.out, 1), unit: 'm' }, { label: '流れ', value: running ? '出ている' : '止まっている' }],
      metric: running ? 3 - v.out : 0, unit: 'm', tone: running ? 'ok' : 'bad', note: running ? '水柱がつながり、サイフォンとして流れています。' : '水柱が途切れていて、流れが始まりません。'
    };
  },
  ok: v => (v.fill === 1 || v.fill === '水で満たした') && (v.seal === 1 || v.seal === '空気が入らない') && v.out < 3,
  fail: v => {
    if (!(v.fill === 1 || v.fill === '水で満たした')) return '空の管では、水は頂点4mまで押し上げられません（水面3mより高い所へは自力で上がれない）。まず管を水で満たします。';
    if (!(v.seal === 1 || v.seal === '空気が入らない')) return 'つなぎ目から空気が入ると、水柱が切れてサイフォンが止まります。';
    return '出口' + aqF(v.out, 1) + 'mは水面3mより高いので、流れ落ちる先がありません。出口を3mより低くします。';
  },
  win: (v) => '水で満たした連続した管なら、出口が水面より低いかぎり、水は山を越えて流れ続けます（サイフォン）。水面3m−出口' + aqF(v.out, 1) + 'm＝' + aqF(3 - v.out, 1) + 'mの水頭で流れます。※大気圧・蒸気圧の限界は考えない教材モデルです。',
  hints: ['サイフォンは「管が水でいっぱい」のときだけ動きます。', '空気が入ると水柱が途切れ、流れは止まります。', '水で満たす＋空気を入れない＋出口を水面より低く、の3つを同時に満たします。'],
  terms: ['siphon', 'absolute', 'pipe'], compare: { k: 'out', min: 2 }
},
'M01-Q09': {
  view: '3D', scene: 'twinwheel', tier: '上級',
  apparatus: '2台の水車への分岐',
  goal: '2台の水車へ同じ流量を送ろう（まず違いを観察してから）。',
  controls: [AQ_R('l', '左のバルブ', 0, 100, 5, 80, '%'), AQ_R('r', '右のバルブ', 0, 100, 5, 30, '%')],
  fixed: '出口の高さ・管の形は同じ・供給は十分',
  read: v => {
    const ql = 0.05 * v.l, qr = 0.05 * v.r;
    return {
      rows: [{ label: '左の流量', value: aqF(ql, 2), unit: 'L/s' }, { label: '右の流量', value: aqF(qr, 2), unit: 'L/s' }, { label: '左右差', value: aqF(Math.abs(ql - qr), 2), unit: 'L/s' }],
      metric: Math.abs(ql - qr), unit: 'L/s', tone: Math.abs(ql - qr) < 0.01 && ql > 0 ? 'ok' : 'warn', note: Math.abs(ql - qr) < 0.01 ? '左右同じ流量です。' : '流量が違うので、水車の回転も変わります。'
    };
  },
  ok: v => v.l === v.r && v.l >= 40,
  fail: v => '左' + v.l + '%・右' + v.r + '%で流量が' + aqF(Math.abs(0.05 * v.l - 0.05 * v.r), 2) + ' L/s違います。同じ水頭・同じ管なら、バルブ開度をそろえると流量もそろいます。',
  win: v => '対称な分岐では、同じ圧力差・同じ抵抗なら流量が等しくなります。両方' + v.l + '%で' + aqF(0.05 * v.l, 2) + ' L/sずつ。',
  hints: ['2台の水車は同じ高さ・同じ形の管でつながっています。', '流量を決めるのは、水頭と流れにくさ（バルブ開度）。', '左右の開度を完全に同じ（40%以上）にそろえます。'],
  terms: ['branch', 'flow', 'wheel'], requireUnequal: { k: 'l', gap: 20 }
},
'M01-Q10': {
  view: '2D', scene: 'leak2d', tier: '上級',
  apparatus: '工場の流量計（入口と出口）',
  goal: '漏れている場所を当て、漏水量を計算しよう。',
  controls: [AQ_S('site', '点検する場所', ['入口', '中央の継ぎ目', '出口'], 0), AQ_R('amount', '予想する漏水量', 0, 6, 1, 0, 'L/分')],
  fixed: '入口 12L/分・出口 8L/分・水はたまっていない（定常）',
  read: v => ({
    rows: [{ label: '入口の流量', value: '12', unit: 'L/分' }, { label: '出口の流量', value: '8', unit: 'L/分' }, { label: '入口と出口の差', value: '4', unit: 'L/分' }, { label: '点検', value: ['入口', '中央の継ぎ目', '出口'][v.site] }],
    metric: 12 - 8, unit: 'L/分', tone: v.site === 1 && v.amount === 4 ? 'ok' : '', note: v.site === 1 && v.amount === 4 ? '漏れは中央、4L/分です。' : '入口と出口の差が、途中で失われた水です。'
  }),
  ok: v => v.site === 1 && v.amount === 4,
  fail: v => v.amount !== 4 ? '入口と出口の差が、そのまま途中で失われた量です。予想は' + v.amount + 'L/分になっています。水はたまっていない（定常）ので、入口・出口の流量の差と予想を比べ直しましょう。'
    : '量は合っています。入口でも出口でもなく、その間の継ぎ目を点検しましょう。',
  win: () => '質量保存：定常状態では 流入 = 流出 + 漏れ。12 = 8 + 4。だから漏れは4L/分で、入口と出口の間（中央の継ぎ目）で起きています。',
  hints: ['水は増えていない（定常）ので、入った量と出た量の差を考えます。', '入口12、出口8。その差はどこかで失われています。', '12 − 8 = 4L/分。場所は入口と出口の間です。'],
  terms: ['flow', 'pipe', 'capacity'], compare: { k: 'amount', min: 1 }
},

/* ================= M02 深海レスキュー ================= */
'M02-Q01': {
  view: '3D', scene: 'sub', tier: '初級',
  apparatus: '水深5mと15mの宝箱',
  goal: '水圧の小さい5mの宝箱から回収しよう（両方の深さを測って比べる）。',
  controls: [AQ_S('box', '回収する宝箱', ['5mの宝箱', '15mの宝箱'], 1)],
  fixed: '水は淡水・探査機は同じ',
  read: v => {
    const d = v.box === '5mの宝箱' || v.box === 0 ? 5 : 15;
    return {
      rows: [{ label: '深度', value: String(d), unit: 'm' }, { label: '水圧（10kPa/mの近似）', value: aqF(d * 10, 0), unit: 'kPa' }],
      metric: d, unit: 'm', tone: d === 5 ? 'ok' : 'warn', note: d === 5 ? '浅い方が水圧は小さいです。' : '深いので水圧が大きくなっています。'
    };
  },
  ok: v => (v.box === '5mの宝箱' || v.box === 0),
  fail: v => (v.box === 0 || v.box === '5mの宝箱') ? '今は深さ5m側を選んでいます。水圧は深さに比例するので、深いほど圧力計の値は大きくなります。もう一方の深さも測って、2つの値を比べましょう。' : '今は深い15m側を選んでいます。水圧は深さに比例します。もう一方の浅い側も測って、2つの値を比べましょう。',
  win: () => '水圧は深さに比例します（P = ρgh）。5mで約50kPa、15mで約150kPa。まず水圧の小さい5mから回収します。',
  hints: ['水圧は「水面からの深さ」で決まります。', '浅いほど水圧は小さいです。', '5mの宝箱を選び、15mと比べて圧力計を見ましょう。'],
  terms: ['depth', 'pressure', 'submersible'], compare: { k: 'box', min: 2 }
},
'M02-Q02': {
  view: '3D', scene: 'sub', tier: '初級',
  apparatus: '水深20m用の耐圧窓',
  goal: '水深20mに耐える、いちばん小さい耐圧（差圧）を選ぼう。',
  controls: [AQ_S('rated', '窓の耐圧', ['50kPa', '100kPa', '150kPa', '200kPa', '250kPa', '300kPa', '400kPa'], 1)],
  fixed: '水深20m・水圧は10kPa/mの教材近似',
  read: v => {
    const need = 200, rated = [50, 100, 150, 200, 250, 300, 400][v.rated];
    return {
      rows: [{ label: '水深', value: '20', unit: 'm' }, { label: '必要な差圧', value: '200', unit: 'kPa' }, { label: '選んだ窓', value: String(rated), unit: 'kPa' }],
      metric: rated, unit: 'kPa', tone: rated === need ? 'ok' : rated > need ? 'warn' : 'bad', note: rated === need ? 'ちょうど必要な耐圧です。' : rated > need ? '耐えますが、最小ではありません。' : '耐圧が足りません。'
    };
  },
  ok: v => [50, 100, 150, 200, 250, 300, 400][v.rated] === 200,
  fail: v => {
    const rated = [50, 100, 150, 200, 250, 300, 400][v.rated];
    return rated < 200 ? '水深20mで必要になる差圧に、' + rated + 'kPaでは足りません。水深1mあたりの水圧から必要な値を計算し直しましょう。' : '耐えることはできますが、条件は「耐えられる中でいちばん小さい耐圧」です。もっと低い耐圧でも耐えられるか、必要な差圧と比べてみましょう。';
  },
  win: () => '20m × 10kPa/m = 200kPa。ゲージ圧の差圧が200kPaなので、耐圧200kPaが最小の合格値です。実際の設計では安全率を加えます（教材の近似）。',
  hints: ['水深1mあたり約10kPaとして計算します。', '20mなら20×10です。', '200kPa。それより大きいと「耐えるが最小ではない」、小さいと不合格です。'],
  terms: ['pressure-difference', 'gauge', 'submersible'], compare: { k: 'rated', min: 2 }
},
'M02-Q03': {
  view: '2D', scene: 'tanks2d', tier: '初級',
  apparatus: '同じ水深30mの左右2地点',
  goal: '左右の地点の水圧を測って、同じかどうか確かめよう。',
  controls: [AQ_S('side', '測る地点', ['左の地点', '右の地点'], 0)],
  fixed: 'どちらも水深30m',
  read: v => {
    const p = aqP(30);
    return {
      rows: [{ label: '水深', value: '30', unit: 'm' }, { label: '水圧', value: aqF(p, 0), unit: 'kPa' }, { label: '測っている場所', value: v.side === 0 ? '左' : '右' }],
      metric: p, unit: 'kPa', tone: 'ok', note: '左右どちらも同じ圧力です。'
    };
  },
  ok: v => v.side === 1,
  fail: () => 'まだ片方の地点しか測っていません。左右を切り替えて、圧力計の値を読み比べてみましょう。',
  win: () => '静止した水では、同じ深さの圧力はどの向き・どの場所でも同じです。30mで約294kPa（10kPa/mの近似なら300kPa）。',
  hints: ['水圧は深さだけで決まります。', '左右は同じ深さ30mです。', '両方の地点で圧力計を読み、同じ値になることを確かめます。'],
  terms: ['pressure', 'depth'], compare: { k: 'side', min: 2 }
},
'M02-Q04': {
  view: '3D', scene: 'bubble', tier: '中級',
  apparatus: '深海の気泡と体積計',
  goal: '泡を深い所と浅い所で測り、体積の変化を確かめよう。',
  controls: [AQ_R('d', '泡の深さ', 5, 40, 5, 40, 'm')],
  fixed: '温度一定・気体量一定・水面で1Lの泡',
  read: v => {
    const vol = 101.3 / (101.3 + 9.81 * v.d);
    return {
      rows: [{ label: '深さ', value: String(v.d), unit: 'm' }, { label: '絶対圧', value: aqF(101.3 + 9.81 * v.d, 0), unit: 'kPa' }, { label: '泡の体積', value: aqF(vol, 2), unit: 'L（水面1Lの泡）' }],
      metric: vol, unit: 'L', tone: v.d <= 10 ? 'ok' : '', note: vol > 0.5 ? '浅いので、水面に近い体積です。' : '深いので押し縮められています。'
    };
  },
  ok: v => v.d <= 10,
  fail: v => '深さ' + v.d + 'mでは体積が' + aqF(101.3 / (101.3 + 9.81 * v.d), 2) + 'Lに縮んでいます。もっと浅い所まで上げて、体積の値がどう変わるか読み比べましょう。',
  win: () => 'ボイルの法則：温度と気体量が一定なら、体積は絶対圧に反比例します。深い所では絶対圧が高いので泡は小さく、浮上するほど大きくなります。',
  hints: ['深いほど水圧が高く、気体は押し縮められます。', '体積 ∝ 1/絶対圧（ボイルの法則）。', '深さ40mと5mで測り、体積が増えることを確かめます。'],
  terms: ['bubble', 'absolute', 'pressure'], compare: { k: 'd', min: 2 }
},
'M02-Q05': {
  view: '2D', scene: 'route2d', tier: '中級',
  apparatus: '3つの救助経路',
  goal: '最大深度50m・耐圧600kPaを守れる経路を選ぼう。',
  controls: [AQ_S('route', '通る経路', ['90m経路', '70m経路', '40m経路'], 0)],
  fixed: '水圧10kPa/m・耐圧600kPa・最大深度50m',
  read: v => {
    const d = [90, 70, 40][v.route], p = d * 10;
    return {
      rows: [{ label: '経路の最深部', value: String(d), unit: 'm' }, { label: '最大差圧', value: String(p), unit: 'kPa' }, { label: '深度50m以内', value: d <= 50 ? '合格' : '超過' }, { label: '600kPa以内', value: p <= 600 ? '合格' : '超過' }],
      metric: p, unit: 'kPa', tone: d === 40 ? 'ok' : 'bad', note: d === 40 ? 'どちらの条件も守れます。' : '条件を超えています。'
    };
  },
  ok: v => [90, 70, 40][v.route] === 40,
  fail: v => {
    const d = [90, 70, 40][v.route];
    return d === 90 ? '90mは深度50mを超え、差圧900kPaは耐圧600kPaも超えます。' : '70mは深度50mを超えます（耐圧は700kPaで600kPa超過）。';
  },
  win: () => '40m経路だけが最深部40m（≤50m）で、差圧400kPa（≤600kPa）。水圧は深さに比例するので、経路の「一番深い所」で判定します。',
  hints: ['経路の途中で一番深い所が基準です。', '50mを超えたら不合格、600kPaを超えても不合格。', '40m経路なら40m・400kPaで両方合格です。'],
  terms: ['pressure-difference', 'submersible', 'depth'], compare: { k: 'route', min: 2 }
},
'M02-Q06': {
  view: '2D', scene: 'density2d', tier: '中級',
  apparatus: '淡水と海水の圧力計',
  goal: '同じ20mの深さで、淡水と海水の水圧を比べよう。',
  controls: [AQ_S('water', '測る水', ['淡水', '海水'], 0)],
  fixed: '深さ20m・淡水1000kg/m³・海水1025kg/m³',
  read: v => {
    const rho = v.water === '海水' || v.water === 1 ? 1025 : 1000, p = aqP(20, rho);
    return {
      rows: [{ label: '水の密度', value: String(rho), unit: 'kg/m³' }, { label: '深さ', value: '20', unit: 'm' }, { label: '水圧', value: aqF(p), unit: 'kPa' }],
      metric: p, unit: 'kPa', tone: v.water === '海水' || v.water === 1 ? 'ok' : '', note: (v.water === '海水' || v.water === 1) ? '海水の方が大きいです。' : '淡水の値です。海水と比べましょう。'
    };
  },
  ok: v => v.water === '海水' || v.water === 1,
  fail: () => '今は淡水を測っています。海水に切り替えて、同じ20mで比べましょう。',
  win: () => 'P = ρgh。深さhが同じなら、密度ρが大きい海水の方が水圧は大きくなります（淡水196kPa、海水201kPa）。',
  hints: ['水圧の式 P = ρgh のρは密度です。', '海水は塩分のぶん密度が大きい（約1025kg/m³）。', '同じ20mで淡水と海水を切り替えて、海水の方が大きいことを確かめます。'],
  terms: ['density', 'pressure', 'depth'], compare: { k: 'water', min: 2 }
},
'M02-Q07': {
  view: '3D', scene: 'hatch', tier: '中級',
  apparatus: '面積を変えられる深海ハッチ',
  goal: '同じ差圧で、面積を2倍にしたときの合力を比べよう。',
  controls: [AQ_S('area', 'ハッチの面積', ['1m²', '2m²'], 0)],
  fixed: '内外の差圧 50kPa',
  read: v => {
    const a = v.area === '2m²' || v.area === 1 ? 2 : 1, f = a * 50;
    return {
      rows: [{ label: '面積', value: String(a), unit: 'm²' }, { label: '差圧', value: '50', unit: 'kPa' }, { label: '合力', value: aqF(f, 0), unit: 'kN' }],
      metric: f, unit: 'kN', tone: a === 2 ? 'ok' : '', note: a === 2 ? '合力は2倍になりました。' : '1m²のときの合力です。'
    };
  },
  ok: v => v.area === '2m²' || v.area === 1,
  fail: () => '面積1m²と2m²を順に測って、合力がどう変わるか比べましょう。',
  win: () => '力 = 圧力 × 面積。差圧が同じなら、面積2倍で合力も2倍（50kN → 100kN）。だから大きなハッチほど強い留め具が必要です。',
  hints: ['圧力は「1m²あたりの力」です。', '合力 = 差圧 × 面積。', '1m²（50kN）と2m²（100kN）を測り比べます。'],
  terms: ['pressure-difference', 'area'], compare: { k: 'area', min: 2 }
},
'M02-Q08': {
  view: '3D', scene: 'pod', tier: '上級',
  apparatus: '救助ポッドとバラスト',
  goal: 'ポッドが上向きに浮くように、おもりを調整しよう。',
  controls: [AQ_R('ballast', 'バラストのおもり', 0, 80, 5, 80, 'kg')],
  fixed: '外形体積0.1m³・ポッド本体40kg・海水1000kg/m³として計算',
  read: v => {
    const buoy = 1000 * 0.1 * AQUA_G, weight = (40 + v.ballast) * AQUA_G, net = buoy - weight;
    return {
      rows: [{ label: '浮力', value: aqF(buoy, 0), unit: 'N' }, { label: '全体の重さ', value: aqF(weight, 0), unit: 'N' }, { label: '差（上向き＋）', value: aqF(net, 0), unit: 'N' }],
      metric: net, unit: 'N', tone: net > 0 ? 'ok' : net === 0 ? 'warn' : 'bad', note: net > 0 ? '上向きに浮きます。' : net === 0 ? 'つり合って動きません。' : '沈みます。'
    };
  },
  ok: v => (40 + v.ballast) < 100 * 0.9,
  fail: v => {
    const net = 1000 * 0.1 * AQUA_G - (40 + v.ballast) * AQUA_G;
    return net <= 0 ? 'おもり' + v.ballast + 'kgでは重さ' + aqF((40 + v.ballast) * AQUA_G, 0) + 'Nが浮力' + aqF(1000 * 0.1 * AQUA_G, 0) + 'N以上で、沈むか動きません。' : 'まだ余裕が少ないです。おもりを減らして、上向きの力を大きくしましょう。';
  },
  win: v => '外形体積が同じなら浮力は一定（約981N）。質量を減らすと重力が小さくなり、上向きの合力が生まれます。おもり' + v.ballast + 'kgで正味' + aqF(1000 * 0.1 * AQUA_G - (40 + v.ballast) * AQUA_G, 0) + 'Nの上向き。',
  hints: ['浮力は「押しのけた水の重さ」で、外形体積が同じなら変わりません。', '上に浮くには 浮力 > 全体の重さ。', '全体の重さを約900N以下（おもり50kg以下）にします。'],
  terms: ['ballast', 'buoyancy', 'gravity'], compare: { k: 'ballast', min: 2 }
},
'M02-Q09': {
  view: '2D', scene: 'pressurecalc', tier: '上級',
  apparatus: '深海研究基地の圧力計算',
  goal: '内外の差圧が800kPaになる深さを選ぼう。',
  controls: [AQ_R('d', '基地の深さ', 60, 100, 10, 60, 'm')],
  fixed: '水圧10kPa/m・大気圧100kPa・艇内100kPa',
  read: v => {
    const gauge = v.d * 10, abs = gauge + 100, diff = abs - 100;
    return {
      rows: [{ label: 'ゲージ圧', value: String(gauge), unit: 'kPa' }, { label: '外の絶対圧', value: String(abs), unit: 'kPa' }, { label: '内の圧力', value: '100', unit: 'kPa' }, { label: '差圧', value: String(diff), unit: 'kPa' }],
      metric: diff, unit: 'kPa', tone: diff === 800 ? 'ok' : '', note: diff === 800 ? '差圧800kPaです。' : 'まだ800kPaではありません。'
    };
  },
  ok: v => v.d === 80,
  fail: v => '深さ' + v.d + 'mでは差圧' + (v.d * 10) + 'kPa。ゲージ圧 = 深さ×10、差圧 = 外の絶対圧 − 内の100kPa で計算します。',
  win: () => '外の絶対圧 = 800（ゲージ）+ 100（大気）= 900kPa。内が100kPaなので差圧 = 900 − 100 = 800kPa。ゲージ圧と差圧が同じになるのは、内側が大気圧と同じときです。',
  hints: ['ゲージ圧は大気圧を0とした圧力です。', '外の絶対圧＝ゲージ圧＋大気圧100kPa。', '差圧＝外の絶対圧−内の100kPa。800kPaになる深さは80mです。'],
  terms: ['absolute', 'gauge', 'pressure-difference'], compare: { k: 'd', min: 2 }
},
'M02-Q10': {
  view: '2D', scene: 'route2d', tier: '上級',
  apparatus: '余裕20%を含む救助経路',
  goal: '許容差圧1000kPaに20%の余裕を加えて、合格する経路を選ぼう。',
  controls: [AQ_S('route', '経路', ['90m経路', '75m経路', '95m経路'], 0)],
  fixed: '水圧10kPa/m・必要耐圧＝水圧×1.2・許容1000kPa',
  read: v => {
    const d = [90, 75, 95][v.route], need = d * 10 * 1.2;
    return {
      rows: [{ label: '最深部', value: String(d), unit: 'm' }, { label: '水圧', value: String(d * 10), unit: 'kPa' }, { label: '必要耐圧（×1.2）', value: aqF(need, 0), unit: 'kPa' }, { label: '判定', value: need <= 1000 ? '合格' : '超過' }],
      metric: need, unit: 'kPa', tone: need <= 1000 ? 'ok' : 'bad', note: need <= 1000 ? '許容内です。' : '許容を超えています。'
    };
  },
  ok: v => [90, 75, 95][v.route] === 75,
  fail: v => {
    const d = [90, 75, 95][v.route];
    return 'この経路では必要耐圧' + aqF(d * 12, 0) + 'kPaが許容を超えています。20%の余裕を加えた値で、3つの経路を比べ直しましょう。';
  },
  win: () => '75m × 10kPa/m × 1.2 = 900kPa ≤ 1000kPa。90mは1080kPa、95mは1140kPaで超過します。余裕を見込むと、深さの上限は約83mです。',
  hints: ['必要耐圧＝水圧×1.2です。', '水圧＝深さ×10kPa/m。', '75mなら900kPaで合格。90mは1080kPaで不合格です。'],
  terms: ['pressure-difference', 'submersible'], compare: { k: 'route', min: 2 }
},

/* ================= M03 噴水アート職人 ================= */
'M03-Q01': {
  view: '3D', scene: 'fountain', tier: '初級',
  apparatus: '垂直噴水（開放タンク）',
  goal: '噴水を3m以上まで上げよう（出口の形はそのまま）。',
  controls: [AQ_R('h', 'タンクの水面', 1, 5, 0.1, 2, 'm')],
  fixed: '出口の高さ 0m・損失なしの理想モデル',
  read: v => ({
    rows: [{ label: '水面', value: aqF(v.h, 1), unit: 'm' }, { label: '噴き出す速さ', value: aqF(aqV(v.h), 2), unit: 'm/s' }, { label: '到達する高さ', value: aqF(v.h, 1), unit: 'm' }],
    metric: v.h, unit: 'm', tone: v.h >= 3 ? 'ok' : 'warn', note: v.h >= 3 ? '3mを超えました。' : 'まだ3mに届きません。'
  }),
  ok: v => v.h >= 3,
  fail: v => '水面' + aqF(v.h, 1) + 'mでは到達高さも約' + aqF(v.h, 1) + 'm。あと' + aqF(3 - v.h, 1) + 'm上げましょう。',
  win: v => '理想モデルでは、噴流の運動エネルギーが位置エネルギーに変わり、水面と同じ高さまで届きます（v = √(2gh)）。水面' + aqF(v.h, 1) + 'm → 到達' + aqF(v.h, 1) + 'm。',
  hints: ['噴水の高さは、噴き出す速さで決まります。', '速さは水面の高さ（水頭）で決まります。', '水面を3m以上に上げましょう。'],
  terms: ['jet', 'head', 'gravity'], compare: { k: 'h', min: 2 }
},
'M03-Q02': {
  view: '3D', scene: 'fountain', tier: '初級',
  apparatus: '角度を変えられる噴水',
  goal: '同じ速さで、いちばん遠くまで届く角度を探そう。',
  controls: [AQ_R('angle', '噴き出す角度', 15, 75, 5, 30, '°')],
  fixed: '噴出速度 5m/s・出口と着地点の高さは同じ',
  read: v => ({
    rows: [{ label: '角度', value: String(v.angle), unit: '°' }, { label: '飛距離', value: aqF(aqRange(0, v.angle, 5, 0), 2), unit: 'm' }, { label: '最高点', value: aqF(aqApex(v.angle, 5), 2), unit: 'm' }],
    metric: aqRange(0, v.angle, 5, 0), unit: 'm', tone: Math.abs(v.angle - 45) <= 3 ? 'ok' : '', note: Math.abs(v.angle - 45) <= 3 ? '最大飛距離です。' : 'まだ遠くできます。'
  }),
  ok: v => Math.abs(v.angle - 45) <= 3,
  fail: v => '角度' + v.angle + '°では飛距離' + aqF(aqRange(0, v.angle, 5, 0), 2) + 'mです。角度を上げ下げして、飛距離がいちばん長くなる所を探しましょう。',
  win: v => 'R = v²sin2θ/g。45°でsin90°=1となり最大。角度' + v.angle + '°で' + aqF(aqRange(0, v.angle, 5, 0), 2) + 'mです。',
  hints: ['飛距離は「横向きの速さ」と「空中にいる時間」の両方で決まります。', '角度を上げると滞空時間は伸びますが、横向きの速さは落ちます。', '45°付近が最大です。数値を確かめましょう。'],
  terms: ['range', 'jet', 'gravity'], compare: { k: 'angle', min: 2 }
},
'M03-Q03': {
  view: '3D', scene: 'fountain', tier: '初級',
  apparatus: '左右2本の噴水',
  goal: '2本の噴水を左右対称にしよう。',
  controls: [AQ_R('l', '左の角度', 15, 75, 5, 30, '°'), AQ_R('r', '右の角度', 15, 75, 5, 60, '°')],
  fixed: '左右の噴出速度は同じ',
  read: v => ({
    rows: [{ label: '左の角度', value: String(v.l), unit: '°' }, { label: '右の角度', value: String(v.r), unit: '°' }, { label: '左右差', value: String(Math.abs(v.l - v.r)), unit: '°' }],
    metric: Math.abs(v.l - v.r), unit: '°', tone: Math.abs(v.l - v.r) <= 2 ? 'ok' : '', note: Math.abs(v.l - v.r) <= 2 ? '対称になりました。' : '角度が違うと形が崩れます。'
  }),
  ok: v => Math.abs(v.l - v.r) <= 2 && v.l >= 25,
  fail: v => '左右の角度差が' + Math.abs(v.l - v.r) + '°あります。速度が同じなら、角度を鏡映（同じ上げ角）にすると軌道も対称になります。',
  win: v => '同じ初速・同じ上げ角なら、空気抵抗を無視した軌道は左右鏡映になります。両方' + v.l + '°で対称です。',
  hints: ['左右の速度はもともと同じです。', '角度が違うと、飛ぶ高さと距離が変わってしまいます。', '左右の角度を同じ値にそろえます（25°以上）。'],
  terms: ['jet', 'range'], compare: { k: 'l', min: 2 }
},
'M03-Q04': {
  view: '2D', scene: 'arc2d', tier: '中級',
  apparatus: '30°・60°・90°の噴水',
  goal: '同じ速さで、最高点がいちばん低い角度を選ぼう。',
  controls: [AQ_S('angle', '角度', ['30°', '60°', '90°'], 1)],
  fixed: '噴出速度 5m/s',
  read: v => {
    const a = [30, 60, 90][v.angle];
    return {
      rows: [{ label: '角度', value: String(a), unit: '°' }, { label: '最高点', value: aqF(aqApex(a, 5), 2), unit: 'm' }, { label: '飛距離', value: aqF(aqRange(0, a, 5, 0), 2), unit: 'm' }],
      metric: aqApex(a, 5), unit: 'm', tone: a === 30 ? 'ok' : '', note: a === 30 ? 'いちばん低い最高点です。' : 'もっと低くできます。'
    };
  },
  ok: v => v.angle === 0,
  fail: v => '最高点は鉛直成分の2乗で決まります。角度を下げると鉛直成分が減り、最高点も下がります。',
  win: () => '最高点 = (v sinθ)²/(2g)。30°で約0.32m、60°で約0.96m、90°で約1.27m。30°がいちばん低いです。',
  hints: ['最高点を決めるのは、上向きの速さ（鉛直成分）です。', '角度を下げると上向きの速さが減ります。', '30°が最も低い最高点です。'],
  terms: ['jet', 'gravity'], compare: { k: 'angle', min: 2 }
},
'M03-Q05': {
  view: '2D', scene: 'arc2d', tier: '中級',
  apparatus: '同じ飛距離になる角度',
  goal: '30°と同じ飛距離になる別の角度を探そう。',
  controls: [AQ_R('angle', '角度', 20, 70, 5, 30, '°')],
  fixed: '噴出速度 5m/s・出口と着地点は同じ高さ',
  read: v => ({
    rows: [{ label: '角度', value: String(v.angle), unit: '°' }, { label: '飛距離', value: aqF(aqRange(0, v.angle, 5, 0), 2), unit: 'm' }, { label: '30°の飛距離', value: aqF(aqRange(0, 30, 5, 0), 2), unit: 'm' }],
    metric: aqRange(0, v.angle, 5, 0), unit: 'm', tone: Math.abs(v.angle - 60) <= 2 ? 'ok' : '', note: Math.abs(v.angle - 60) <= 2 ? '30°と同じ飛距離です。' : 'まだ一致していません。'
  }),
  ok: v => Math.abs(v.angle - 60) <= 2,
  fail: v => v.angle < 45 ? '45°より小さい側では、30°より遠くへは飛びません（飛距離は45°で最大）。45°を超える側でも、同じ飛距離になる角度がないか探しましょう。' : '45°を超える側で、30°と同じ飛距離になる角度がないか探しましょう。',
  win: () => 'R = v²sin2θ/g。sin(2×30°)=sin60°、sin(2×60°)=sin120°=sin60°。だから30°と60°は同じ飛距離です（互いに余角の組）。',
  hints: ['飛距離の式には sin2θ が出てきます。', 'sin60°とsin120°は同じ値です。', '30°の相棒は60°です。'],
  terms: ['range'], compare: { k: 'angle', min: 2 }
},
'M03-Q06': {
  view: '2D', scene: 'arc2d', tier: '中級',
  apparatus: '高さの違う2つの出口',
  goal: '水面2mのタンクで、噴出速度が大きい出口を選ぼう。',
  controls: [AQ_S('out', '出口の高さ', ['0.5m', '1.0m'], 1)],
  fixed: '水面 2m・同じ形の出口',
  read: v => {
    const h = v.out === 0 || v.out === '0.5m' ? 0.5 : 1.0, speed = aqV(2 - h);
    return {
      rows: [{ label: '出口の高さ', value: aqF(h, 1), unit: 'm' }, { label: '水面との差', value: aqF(2 - h, 1), unit: 'm' }, { label: '噴出速度', value: aqF(speed, 2), unit: 'm/s' }],
      metric: speed, unit: 'm/s', tone: h === 0.5 ? 'ok' : '', note: h === 0.5 ? '低い出口の方が速いです。' : 'もっと速くできます。'
    };
  },
  ok: v => v.out === 0 || v.out === '0.5m',
  fail: () => '出口が高いほど、水面との高低差は小さくなります。噴出速度が何で決まるか、2つの出口の値を読み比べましょう。',
  win: () => 'v = √(2gh)（hは水面と出口の差）。0.5mの出口はh=1.5mで約5.4m/s、1.0mの出口はh=1.0mで約4.4m/s。',
  hints: ['噴出速度を決めるのは、水面と出口の高低差です。', '低い出口ほど高低差が大きくなります。', '0.5mの出口の方が速いです。'],
  terms: ['jet', 'head'], compare: { k: 'out', min: 2 }
},
'M03-Q07': {
  view: '3D', scene: 'fountain', tier: '中級',
  apparatus: '断面積を変えられるノズル',
  goal: '水頭を変えずに断面積を半分にして、流量がどうなるか確かめよう。',
  controls: [AQ_S('area', 'ノズルの断面積', ['100%（基準）', '50%', '25%'], 0)],
  fixed: '水頭 2m・同じ形のノズル',
  read: v => {
    const r = v.area === '50%' || v.area === 1 ? 0.5 : v.area === '25%' || v.area === 2 ? 0.25 : 1;
    const q0 = 2.0, q = q0 * r;
    return {
      rows: [{ label: '断面積', value: String(Math.round(r * 100)) + '%' }, { label: '噴出速度', value: aqF(aqV(2), 2), unit: 'm/s' }, { label: '流量', value: aqF(q, 2), unit: 'L/s（基準2.0）' }],
      metric: q, unit: 'L/s', tone: r === 0.5 ? 'ok' : '', note: r === 0.5 ? '流量はちょうど半分です。' : '断面積と流量の関係を見ましょう。'
    };
  },
  ok: v => v.area === '50%' || v.area === 1,
  fail: () => '流量 = 断面積 × 速さ。水頭が同じなら速さは変わりません。断面積を切り替えて、流量の値がどう変わるか見比べましょう。',
  win: () => 'Q = A × v。水頭が同じなら v は一定なので、断面積を半分にすると流量も半分（2.0 → 1.0L/s）になります。実際は損失で少し変わります。',
  hints: ['流量は「断面積×速さ」。', '水頭が同じなので速さは同じです。', '断面積を50%にすると流量も約50%です。'],
  terms: ['nozzle', 'flow', 'area'], compare: { k: 'area', min: 2 }
},
'M03-Q08': {
  view: '2D', scene: 'arc2d', tier: '上級',
  apparatus: '地面の的へ水平噴射',
  goal: '水面2mのタンクで、地面までいちばん遠く届く出口の高さを選ぼう。',
  controls: [AQ_S('out', '出口の高さ', ['0.5m', '1.0m', '1.5m'], 0)],
  fixed: '水面 2m・水平に噴射',
  read: v => {
    const h = [0.5, 1.0, 1.5][v.out], rng = 2 * Math.sqrt(Math.max(0, h * (2 - h)));
    return {
      rows: [{ label: '出口の高さ', value: aqF(h, 1), unit: 'm' }, { label: '噴出速度', value: aqF(aqV(2 - h), 2), unit: 'm/s' }, { label: '地面までの飛距離', value: aqF(rng, 2), unit: 'm' }],
      metric: rng, unit: 'm', tone: h === 1 ? 'ok' : '', note: h === 1 ? 'いちばん遠くへ届きます。' : 'まだ遠くできます。'
    };
  },
  ok: v => v.out === 1,
  fail: v => '飛距離は 2√(h(2−h))。出口が低すぎると速さは出ますが落下が早く、高すぎると速さが出ません。低い側・真ん中・高い側の飛距離を読み比べましょう。',
  win: () => '水平到達距離 = 2√(h(H−h))。H=2mではh=1mで最大2.0m。速さ（水頭）と落下時間のバランスが取れる高さです。',
  hints: ['遠くへ飛ばすには、速さと滞空時間の両方が必要です。', '出口を下げると速いがすぐ落ち、上げると遅いが長く落ちます。', '水面のちょうど半分、1.0mが最適です。'],
  terms: ['range', 'jet', 'gravity'], compare: { k: 'out', min: 2 }
},
'M03-Q09': {
  view: '3D', scene: 'fountain', tier: '上級',
  apparatus: '高さの違う2段の噴水',
  goal: '出口1mと2mの噴水が、どちらも水面3mの高さまで届くことを確かめよう。',
  controls: [AQ_S('out', '出口の高さ', ['1m', '2m'], 0)],
  fixed: '水面 3m・損失なし',
  read: v => {
    const h = v.out === 0 || v.out === '1m' ? 1 : 2;
    return {
      rows: [{ label: '出口', value: String(h), unit: 'm' }, { label: '噴出速度', value: aqF(aqV(3 - h), 2), unit: 'm/s' }, { label: '到達する高さ（地面から）', value: aqF(h + (3 - h), 1), unit: 'm' }],
      metric: 3, unit: 'm', tone: 'ok', note: 'どちらも水面と同じ3mまで届きます。'
    };
  },
  ok: v => v.out === 1,
  fail: () => 'まだ片方の出口しか見ていません。出口1mと2mを切り替えて、到達点が同じになることを確かめましょう。',
  win: () => '出口で得た運動エネルギー v²/2 = g(H−h) が、すべて位置エネルギーに変わると、到達高さは h + (H−h) = H（水面）です。損失がなければ出口の高さによらず3mに届きます。',
  hints: ['噴流のエネルギーは、水面との高低差で決まります。', '出口が高いと初速は遅いですが、その分高い所から出発します。', 'どちらも3m。切り替えて確かめましょう。'],
  terms: ['jet', 'gravity', 'head'], compare: { k: 'out', min: 2 }
},
'M03-Q10': {
  view: '3D', scene: 'fountain', tier: '上級',
  apparatus: '節水アート大会の2本の噴水',
  goal: '合計8L/分・左右同じ流量に調整しよう（6〜8L/分の範囲）。',
  controls: [AQ_R('l', '左の流量', 1, 5, 0.5, 2, 'L/分'), AQ_R('r', '右の流量', 1, 5, 0.5, 2, 'L/分')],
  fixed: '合計6L/分以上8L/分以下・左右同じ',
  read: v => ({
    rows: [{ label: '左', value: aqF(v.l, 1), unit: 'L/分' }, { label: '右', value: aqF(v.r, 1), unit: 'L/分' }, { label: '合計', value: aqF(v.l + v.r, 1), unit: 'L/分' }],
    metric: v.l + v.r, unit: 'L/分', tone: v.l === v.r && v.l + v.r === 8 ? 'ok' : 'warn', note: '合計' + aqF(v.l + v.r, 1) + 'L/分・左右差' + aqF(Math.abs(v.l - v.r), 1) + 'L/分。'
  }),
  ok: v => v.l === v.r && (v.l + v.r) === 8,
  fail: v => {
    if (v.l !== v.r) return '左右差が' + aqF(Math.abs(v.l - v.r), 1) + 'L/分あります。同じ流量にそろえましょう。';
    return '左右は同じですが合計' + aqF(v.l + v.r, 1) + 'L/分で、条件の範囲と目標に合っていません。左右を同じまま合計を少しずつ変えて、両方を満たす値を見つけましょう。';
  },
  win: v => '4＋4＝8L/分で、左右も同じ。複数の条件（合計の上限・下限・左右均等）を同時に満たす設計です。',
  hints: ['条件は3つ：合計6L/分以上、8L/分以下、左右同じ。', '左右同じなので合計は必ず偶数（2L/分刻み）。', '4＋4＝8L/分が条件をすべて満たします。'],
  terms: ['flow', 'branch', 'nozzle'], compare: { k: 'l', min: 2 }
},

/* ================= M04 ダムを守れ！ ================= */
'M04-Q01': {
  view: '3D', scene: 'dam', tier: '初級',
  apparatus: '雨のダム（流入10L/s・放流6L/s）',
  goal: '時間を進めて、ダムの水量がどう変わるか観察しよう。',
  controls: [AQ_R('t', '経過時間', 0, 20, 1, 0, '秒')],
  fixed: '流入 10L/s・放流 6L/s・初期水量 60L',
  read: v => {
    const vol = 60 + (10 - 6) * v.t;
    return {
      rows: [{ label: '経過時間', value: String(v.t), unit: '秒' }, { label: '入った量', value: String(10 * v.t), unit: 'L' }, { label: '出た量', value: String(6 * v.t), unit: 'L' }, { label: '水量', value: aqF(vol, 0), unit: 'L' }],
      metric: vol, unit: 'L', tone: vol > 60 ? 'warn' : '', note: vol > 60 ? '水量が増えています。' : 'まだ時間を進めていません。'
    };
  },
  ok: v => v.t >= 10,
  fail: v => '時間をほとんど進めていないので、水量の変化が見えていません。時間を進めて、水量の値がどう変わるか観察しよう。',
  win: v => '流入10 − 放流6 = 毎秒4L増。' + v.t + '秒で' + aqF(60 + 4 * v.t, 0) + 'Lに。流入が多いので水量は増え続けます。',
  hints: ['水量の変化 = （流入 − 放流）× 時間。', '10 − 6 = 4L/s の増加です。', '時間を進めると水量が増えていきます。'],
  terms: ['inflow', 'discharge', 'capacity'], compare: { k: 't', min: 2 }
},
'M04-Q02': {
  view: '2D', scene: 'balance2d', tier: '初級',
  apparatus: '流入20L/sのダム',
  goal: '水量を一定に保つ放流量にしよう。',
  controls: [AQ_R('out', '放流量', 0, 40, 2, 0, 'L/s')],
  fixed: '流入 20L/s・水位を一定に保ちたい',
  read: v => ({
    rows: [{ label: '流入', value: '20', unit: 'L/s' }, { label: '放流', value: String(v.out), unit: 'L/s' }, { label: '毎秒の変化', value: aqF(v.out - 20, 0), unit: 'L/s' }],
    metric: v.out - 20, unit: 'L/s', tone: v.out === 20 ? 'ok' : '', note: v.out === 20 ? '水量は変わりません。' : v.out < 20 ? 'たまっていきます。' : '水位が下がります。'
  }),
  ok: v => v.out === 20,
  fail: v => v.out < 20 ? '放流' + v.out + 'L/sでは毎秒' + (20 - v.out) + 'Lたまります。' : '放流' + v.out + 'L/sでは毎秒' + (v.out - 20) + 'L減ります。',
  win: () => '流入と放流が等しいとき、貯水量の変化は0。20L/sで水位が保たれます。',
  hints: ['水量が変わらないのは、入る量と出る量が同じとき。', '流入は20L/sです。', '放流も20L/sにします。'],
  terms: ['inflow', 'discharge', 'capacity'], compare: { k: 'out', min: 2 }
},
'M04-Q03': {
  view: '3D', scene: 'dam', tier: '初級',
  apparatus: 'ダムの壁（水圧の測定点）',
  goal: '壁のどこにいちばん強い水圧がかかるか、測って確かめよう。',
  controls: [AQ_R('d', '測る深さ', 1, 9, 1, 1, 'm')],
  fixed: '水位 10m・水は淡水',
  read: v => {
    const p = aqP(v.d);
    return {
      rows: [{ label: '水面からの深さ', value: String(v.d), unit: 'm' }, { label: '水圧', value: aqF(p), unit: 'kPa' }, { label: '壁の位置', value: v.d <= 3 ? '上の方' : v.d <= 6 ? '中ほど' : '底に近い' }],
      metric: p, unit: 'kPa', tone: v.d >= 8 ? 'ok' : '', note: v.d >= 8 ? '底に近いほど強い圧力です。' : '深い所も測って比べましょう。'
    };
  },
  ok: v => v.d >= 8,
  fail: v => '深さ' + v.d + 'mでは' + aqF(aqP(v.d)) + 'kPa。深さに比例して圧力が大きくなっています。もっと深い所も測って、値がどう変わるか比べましょう。',
  win: v => 'P = ρgh。深さ' + v.d + 'mで' + aqF(aqP(v.d)) + 'kPa。底に近いほど水圧が大きく、ダムの壁は下ほど厚く作られます。',
  hints: ['水圧は水面からの深さで決まります。', '深いほど圧力は大きいです。', '底に近い9mを測り、上の方と比べます。'],
  terms: ['pressure', 'depth', 'dam'], compare: { k: 'd', min: 2 }
},
'M04-Q04': {
  view: '3D', scene: 'dam', tier: '中級',
  apparatus: '発電と水門への配分',
  goal: '流入30L/sを、発電10L/s以上・水門15L/s以上に分けよう。',
  controls: [AQ_R('p', '発電へ', 0, 20, 1, 0, 'L/s'), AQ_R('g', '水門へ', 0, 20, 1, 0, 'L/s')],
  fixed: '流入 30L/s・水位一定',
  read: v => ({
    rows: [{ label: '発電へ', value: String(v.p), unit: 'L/s' }, { label: '水門へ', value: String(v.g), unit: 'L/s' }, { label: '合計', value: String(v.p + v.g), unit: 'L/s（流入30）' }],
    metric: v.p + v.g, unit: 'L/s', tone: v.p >= 10 && v.g >= 15 && v.p + v.g === 30 ? 'ok' : '', note: v.p + v.g === 30 ? '収支が合っています。' : '合計が流入と一致していません。'
  }),
  ok: v => v.p >= 10 && v.g >= 15 && v.p + v.g === 30,
  fail: v => {
    if (v.p + v.g !== 30) return '合計' + (v.p + v.g) + 'L/sで、流入30L/sと合いません。水位を一定に保つには合計30L/s必要です。';
    if (v.p < 10) return '発電が' + v.p + 'L/sで、10L/s以上に足りません。';
    return '水門が' + v.g + 'L/sで、15L/s以上に足りません。';
  },
  win: () => '15＋15＝30L/s。発電の下限10L/s・水門の下限15L/sを満たし、流入と放流の収支も一致します。',
  hints: ['水位一定なので、放流の合計は流入と同じ30L/s。', '発電は10L/s以上、水門は15L/s以上。', '15＋15＝30が条件をすべて満たします。'],
  terms: ['discharge', 'gate', 'inflow'], compare: { k: 'p', min: 2 }
},
'M04-Q05': {
  view: '2D', scene: 'balance2d', tier: '中級',
  apparatus: '大雨前のダム（残り10L）',
  goal: '10秒後にあふれない、最小の放流量を選ぼう。',
  controls: [AQ_R('out', '一定の放流量', 0, 5, 0.5, 0, 'L/s')],
  fixed: '現在90L・容量100L・流入3L/s・10秒間',
  read: v => {
    const vol = 90 + (3 - v.out) * 10;
    return {
      rows: [{ label: '10秒で入る量', value: '30', unit: 'L' }, { label: '10秒で出る量', value: aqF(v.out * 10, 0), unit: 'L' }, { label: '10秒後の水量', value: aqF(vol, 0), unit: 'L（容量100）' }],
      metric: vol, unit: 'L', tone: vol <= 100 ? 'ok' : 'bad', note: vol <= 100 ? 'あふれません。' : 'あふれます。'
    };
  },
  ok: v => v.out >= 2 && 90 + (3 - v.out) * 10 <= 100,
  fail: v => '10秒で30L入ります。残りの容量と比べて、あふれないために何L出す必要があるか考え、放流量を上げて確かめましょう。',
  win: v => '放流' + v.out + 'L/s×10秒＝' + aqF(v.out * 10, 0) + 'L。水量は' + aqF(90 + (3 - v.out) * 10, 0) + 'Lで容量内。最小は2L/sです。',
  hints: ['残りの容量は100 − 90 = 10Lです。', '10秒で入る量は3×10＝30L。', '30 − 10 = 20Lを10秒で出すので、2L/sが必要です。'],
  terms: ['capacity', 'discharge', 'inflow'], compare: { k: 'out', min: 2 }
},
'M04-Q06': {
  view: '2D', scene: 'balance2d', tier: '中級',
  apparatus: '下流の町を守るダム',
  goal: '下流の上限8L/sを守るとき、必要な貯水の空きを求めよう。',
  controls: [AQ_R('out', '下流への放流量', 0, 12, 1, 0, 'L/s')],
  fixed: '流入12L/s・下流の上限8L/s・10秒間',
  read: v => {
    const spare = (12 - Math.min(8, v.out)) * 10;
    return {
      rows: [{ label: '流入', value: '12', unit: 'L/s' }, { label: '放流（上限8）', value: String(Math.min(8, v.out)), unit: 'L/s' }, { label: 'ためる量（10秒）', value: aqF(spare, 0), unit: 'L' }],
      metric: spare, unit: 'L', tone: v.out === 8 ? 'ok' : '', note: v.out === 8 ? '空き40Lが必要です。' : '下流の上限まで放流すると、必要な空きが分かります。'
    };
  },
  ok: v => v.out === 8,
  fail: v => v.out < 8 ? '放流' + v.out + 'L/sでは、ためる量がもっと増えてしまいます。下流の上限まで放流したとき、必要な空きがいくつになるか見ましょう。' : '下流の上限は8L/sです。それ以上は流せません。',
  win: () => '12 − 8 = 4L/s があふれる分。10秒で40L。だから少なくとも40Lの空きが必要です。',
  hints: ['下流へ流せるのは最大8L/sまで。', '流入12L/sとの差4L/sは、ダムにためるしかありません。', '4L/s × 10秒 = 40Lの空きが必要です。'],
  terms: ['capacity', 'discharge', 'inflow'], compare: { k: 'out', min: 2 }
},
'M04-Q07': {
  view: '3D', scene: 'reservoir', tier: '中級',
  apparatus: '面積の違う2つの貯水池',
  goal: '同じ水量を入れて、AとBの水位の上がり方を比べよう（AはBの2倍の面積）。',
  controls: [AQ_R('vol', '入れる水量', 0, 40, 5, 0, 'm³')],
  fixed: 'Aの水面積 20m²・Bの水面積 10m²・垂直な壁',
  read: v => ({
    rows: [{ label: '入れた水量', value: String(v.vol), unit: 'm³' }, { label: 'Aの水位上昇', value: aqF(v.vol / 20, 2), unit: 'm' }, { label: 'Bの水位上昇', value: aqF(v.vol / 10, 2), unit: 'm' }],
    metric: v.vol / 10, unit: 'm', tone: v.vol >= 20 ? 'ok' : '', note: 'AはBの半分の上がり方です。'
  }),
  ok: v => v.vol >= 20,
  fail: () => 'まだ水位の変化を読み取れていません。水量を変えて、AとBの水位の上がり方を読み比べましょう。',
  win: v => '水位上昇 = 体積 ÷ 水面積。Aは20m²、Bは10m²なので、同じ' + v.vol + 'm³でもAは' + aqF(v.vol / 20, 2) + 'm、Bは' + aqF(v.vol / 10, 2) + 'm。面積2倍で上昇は半分です。',
  hints: ['水位の上がり方は「入れた体積 ÷ 水面の面積」。', 'Aの面積はBの2倍です。', '同じ水量なら、Aの上昇はBの半分になります。'],
  terms: ['capacity', 'area', 'dam'], compare: { k: 'vol', min: 2 }
},
'M04-Q08': {
  view: '2D', scene: 'power2d', tier: '上級',
  apparatus: '3つの発電案',
  goal: '同じ効率で、いちばん発電出力が大きい案を選ぼう。',
  controls: [AQ_S('plan', '発電案', ['3m×4L/s', '2m×5L/s', '1m×10L/s'], 1)],
  fixed: '同じ効率・出力は水頭×流量に比例',
  read: v => {
    const plans = [[3, 4], [2, 5], [1, 10]], [h, q] = plans[v.plan], rel = h * q;
    return {
      rows: [{ label: '水頭', value: String(h), unit: 'm' }, { label: '流量', value: String(q), unit: 'L/s' }, { label: '水頭×流量', value: String(rel), unit: '（相対値）' }, { label: '比較', value: rel === 12 ? '最大' : '小さい' }],
      metric: rel, unit: '', tone: rel === 12 ? 'ok' : '', note: rel === 12 ? 'いちばん大きい出力です。' : 'もっと大きい案があります。'
    };
  },
  ok: v => v.plan === 0,
  fail: () => '出力は 水頭×流量 に比例します。3つの案それぞれの積を計算して、いちばん大きいものを選びましょう。',
  win: () => 'P = ρgQH（同じ効率なら比例）。3m×4L/s＝12が最大で、2×5と1×10はどちらも10。水頭と流量の積で比べます。',
  hints: ['発電出力は「水頭×流量」に比例します。', '3×4、2×5、1×10 を計算してみましょう。', '12が最大なので3m×4L/sです。'],
  terms: ['dam', 'flow', 'head'], compare: { k: 'plan', min: 2 }
},
'M04-Q09': {
  view: '2D', scene: 'timeline2d', tier: '上級',
  apparatus: '2区間の洪水対応',
  goal: '前半4L/s・後半4L/sで、容量内かつ最後に50Lへ戻る計画を作ろう。',
  controls: [AQ_R('a', '前半10秒の放流', 0, 6, 0.5, 0, 'L/s'), AQ_R('b', '後半10秒の放流', 0, 6, 0.5, 0, 'L/s')],
  fixed: '現在50L・容量80L・流入6→2L/s・放流は各区間一定・最大4L/s',
  read: v => {
    const l1 = 50 + (6 - v.a) * 10, l2 = l1 + (2 - v.b) * 10;
    return {
      rows: [{ label: '前半終了時', value: aqF(l1, 0), unit: 'L' }, { label: '後半終了時', value: aqF(l2, 0), unit: 'L' }, { label: '最大水量', value: aqF(Math.max(l1, l2, 50), 0), unit: 'L（容量80）' }],
      metric: l2, unit: 'L', tone: l1 <= 80 && l2 === 50 && v.a <= 4 && v.b <= 4 ? 'ok' : 'bad', note: '最後' + aqF(l2, 0) + 'L。'
    };
  },
  ok: v => v.a === 4 && v.b === 4,
  fail: v => {
    const l1 = 50 + (6 - v.a) * 10;
    if (v.a > 4 || v.b > 4) return '放流の上限は4L/sです。';
    if (l1 > 80) return '前半で' + aqF(l1, 0) + 'Lになり、容量80Lを超えます。流入と放流の差から前半で増える量を計算し、放流を増やして確かめましょう。';
    return '前半' + v.a + 'L/s・後半' + v.b + 'L/sでは最後' + aqF(50 + (6 - v.a) * 10 + (2 - v.b) * 10, 0) + 'L。最後を50Lにするには、入る量と出る量を合わせます。';
  },
  win: () => '前半：50＋(6−4)×10＝70L（≤80）。後半：70＋(2−4)×10＝50L。どちらの区間も放流4L/sで、容量と放流上限を守りながら元の水量に戻せます。',
  hints: ['前半は流入6L/s、後半は2L/sです。', '前半で増える量＝(6−放流)×10、後半は(2−放流)×10。', '両方4L/sで、70L→50Lと戻ります。'],
  terms: ['capacity', 'discharge', 'inflow'], compare: { k: 'a', min: 2 }
},
'M04-Q10': {
  view: '2D', scene: 'timeline2d', tier: '上級',
  apparatus: 'ダム総合司令（2区間）',
  goal: '水量40〜80L・放流2〜4L/sを守り、最後に60Lへ戻そう。',
  controls: [AQ_R('a', '前半の放流', 0, 6, 0.5, 0, 'L/s'), AQ_R('b', '後半の放流', 0, 6, 0.5, 0, 'L/s')],
  fixed: '現在60L・範囲40〜80L・流入5→1L/s・放流は各区間2〜4L/s',
  read: v => {
    const l1 = 60 + (5 - v.a) * 10, l2 = l1 + (1 - v.b) * 10;
    return {
      rows: [{ label: '前半終了時', value: aqF(l1, 0), unit: 'L' }, { label: '後半終了時', value: aqF(l2, 0), unit: 'L' }, { label: '放流の範囲', value: (v.a >= 2 && v.a <= 4 && v.b >= 2 && v.b <= 4) ? '守っている' : '外れている' }],
      metric: l2, unit: 'L', tone: l1 >= 40 && l1 <= 80 && l2 === 60 && v.a >= 2 && v.a <= 4 && v.b >= 2 && v.b <= 4 ? 'ok' : 'bad', note: '最後' + aqF(l2, 0) + 'L。'
    };
  },
  ok: v => v.a === 4 && v.b === 2,
  fail: v => {
    if (v.a < 2 || v.a > 4 || v.b < 2 || v.b > 4) return '放流は各区間2〜4L/sの範囲です。';
    const l1 = 60 + (5 - v.a) * 10;
    if (l1 > 80 || l1 < 40) return '前半で' + aqF(l1, 0) + 'Lになり、40〜80Lの範囲を外れます。';
    return '最後' + aqF(60 + (5 - v.a) * 10 + (1 - v.b) * 10, 0) + 'L。60Lに戻すには、前半と後半の増減を合わせます。';
  },
  win: () => '前半：60＋(5−4)×10＝70L。後半：70＋(1−2)×10＝60L。放流は4L/sと2L/sで範囲内、途中も70Lで範囲内です。',
  hints: ['前半は流入5L/s、後半は1L/sです。', '最後を60Lに戻すには、前半で増えた分を後半で減らします。', '前半4L/s（70L）、後半2L/s（60L）です。'],
  terms: ['capacity', 'discharge', 'gate'], compare: { k: 'a', min: 2 }
},

/* ================= M05 水圧実験ボックス ================= */
'M05-Q01': {
  view: '2D', scene: 'bottle2d', tier: '初級',
  apparatus: '3つの穴のあいたペットボトル',
  goal: 'いちばん水圧が大きい穴を選ぼう。',
  controls: [AQ_S('hole', '測る穴', ['水面から2cm', '5cm', '8cm'], 0)],
  fixed: '水面の高さは同じ・静止した水',
  read: v => {
    const d = [2, 5, 8][v.hole], p = aqP(d / 100);
    return {
      rows: [{ label: '水面からの深さ', value: String(d), unit: 'cm' }, { label: '水圧', value: aqF(p, 3), unit: 'kPa' }, { label: '噴き出す勢い', value: d === 8 ? 'いちばん強い' : d === 5 ? '中くらい' : '弱い' }],
      metric: p, unit: 'kPa', tone: d === 8 ? 'ok' : '', note: d === 8 ? 'いちばん深い穴が最大です。' : 'もっと深い穴があります。'
    };
  },
  ok: v => v.hole === 2,
  fail: () => '水圧は深さに比例します。3つの穴の深さと圧力の値を読み比べて、いちばん大きい所を探しましょう。',
  win: () => 'P = ρg×0.08m ≒ 0.78kPa。深い穴ほど水圧が大きく、水は勢いよく飛び出します。',
  hints: ['水圧は「水面からの深さ」で決まります。', '3つの穴で深さが違います。', 'いちばん深い8cmの穴が最大です。'],
  terms: ['pressure', 'depth'], compare: { k: 'hole', min: 2 }
},
'M05-Q02': {
  view: '2D', scene: 'tanks2d', tier: '初級',
  apparatus: '形の違う3つの容器',
  goal: '3つの容器を同じ深さで測り、水圧が同じか確かめよう。',
  controls: [AQ_S('tank', '測る容器', ['A（細長い）', 'B（広い）', 'C（逆台形）'], 0), AQ_R('d', '測る深さ', 0.5, 2, 0.5, 0.5, 'm')],
  fixed: '同じ水・同じ深さ',
  read: v => ({
    rows: [{ label: '測る深さ', value: aqF(v.d, 1), unit: 'm' }, { label: '水圧', value: aqF(aqP(v.d)), unit: 'kPa' }, { label: '容器', value: ['A', 'B', 'C'][v.tank] }],
    metric: aqP(v.d), unit: 'kPa', tone: 'ok', note: 'どの容器でも同じ値です。'
  }),
  ok: v => v.d >= 1,
  fail: () => 'もっと深い所で、3つの容器を順に測って、水圧の値が同じかどうか比べましょう。',
  win: v => 'P = ρgh。深さ' + aqF(v.d, 1) + 'mで' + aqF(aqP(v.d)) + 'kPa。容器の形や水の量が違っても、同じ深さなら同じ水圧です。',
  hints: ['水圧の式に出てくるのは密度と深さだけ。', '容器の形は式に入りません。', '3つとも同じ深さで測ると同じ値になります。'],
  terms: ['pressure', 'depth', 'tank'], compare: { k: 'tank', min: 3 }
},
'M05-Q03': {
  view: '2D', scene: 'directions2d', tier: '初級',
  apparatus: '向きを変えられる圧力計',
  goal: '同じ深さで、上・横・下の3方向の圧力を測って比べよう。',
  controls: [AQ_S('dir', '圧力計の向き', ['上向き', '横向き', '下向き'], 0), AQ_R('d', '測る深さ', 0.5, 2, 0.5, 0.5, 'm')],
  fixed: '静止した水',
  read: v => ({
    rows: [{ label: '深さ', value: aqF(v.d, 1), unit: 'm' }, { label: '向き', value: ['上向き', '横向き', '下向き'][v.dir] }, { label: '圧力', value: aqF(aqP(v.d)), unit: 'kPa' }],
    metric: aqP(v.d), unit: 'kPa', tone: 'ok', note: '向きを変えても同じ値です。'
  }),
  ok: v => v.d >= 1,
  fail: () => 'もっと深い所で、深さを変えずに3方向を順に測って、3つの値を比べましょう。',
  win: () => '静止した流体の1点では、圧力はどの向きにも同じ大きさで働きます（パスカルの原理の考え方）。',
  hints: ['水は下からだけでなく、横からも上からも押します。', '静止した水では、向きによる違いはありません。', '3方向とも同じ値になることを確かめます。'],
  terms: ['pressure'], compare: { k: 'dir', min: 3 }
},
'M05-Q04': {
  view: '3D', scene: 'bottle', tier: '中級',
  apparatus: '穴をふさいだ密閉ボトル',
  goal: '水が続けて流れるように、ボトルの上部を工夫しよう。',
  controls: [AQ_S('vent', '上部のふた', ['密閉したまま', '空気穴をあける'], 0), AQ_R('t', '観察する時間', 0, 10, 1, 0, '秒')],
  fixed: '底近くの小穴・水は半分',
  read: v => {
    const open = v.vent === '空気穴をあける' || v.vent === 1;
    const flow = open ? 0.8 : Math.max(0, 0.8 - 0.09 * v.t);
    return {
      rows: [{ label: '上部', value: open ? '空気が入る' : '密閉' }, { label: '流れ', value: aqF(flow, 2), unit: 'L/s' }, { label: '時間', value: String(v.t), unit: '秒' }],
      metric: flow, unit: 'L/s', tone: open && flow > 0.7 ? 'ok' : 'bad', note: open ? '空気が入り、流れが続きます。' : '時間とともに流れが弱まります。'
    };
  },
  ok: v => (v.vent === '空気穴をあける' || v.vent === 1) && v.t >= 5,
  fail: v => (v.vent === '空気穴をあける' || v.vent === 1) ? '空気穴をあけたら、時間を5秒以上進めて流れが続くことを確かめましょう。'
    : '密閉したままだと、出た水のぶん内部の空気が膨らみ、内圧が下がって流れが弱まります。上部に空気の通り道を作りましょう。',
  win: () => '空気穴があると外の空気が入り、ボトル内の圧力が下がらずに水が流れ続けます。密閉のままだと内圧が下がり、流れは止まっていきます。',
  hints: ['水が出たぶん、中の空気はどうなるでしょう？', '密閉すると空気が膨らみ、内圧が下がります。', '上部に空気穴をあけ、5秒以上流れを観察します。'],
  terms: ['air', 'sealed', 'pressure-difference'], compare: { k: 't', min: 2 }
},
'M05-Q05': {
  view: '3D', scene: 'cup', tier: '中級',
  apparatus: '逆さにしたコップ',
  goal: 'コップを深く沈めて、中の空気がどうなるか観察しよう。',
  controls: [AQ_R('d', '沈める深さ', 0, 3, 0.5, 0, 'm')],
  fixed: 'コップの空気 0.5L・温度一定',
  read: v => {
    const vol = 0.5 * 101.3 / (101.3 + 9.81 * v.d), level = (0.5 - vol) / 0.5 * 100;
    return {
      rows: [{ label: '深さ', value: aqF(v.d, 1), unit: 'm' }, { label: '空気の体積', value: aqF(vol, 2), unit: 'L' }, { label: 'コップ内に水が入った割合', value: aqF(level, 0), unit: '%' }],
      metric: vol, unit: 'L', tone: v.d >= 2 ? 'ok' : '', note: v.d >= 2 ? '空気が押し縮められ、水が入ってきました。' : 'まだ浅く、空気が空間を占めています。'
    };
  },
  ok: v => v.d >= 2,
  fail: () => '深さ2m以上まで沈めて、空気の体積が減る（水が入る）ことを観察しましょう。',
  win: () => '閉じ込められた空気が空間を占めるので、浅いうちは水が入りにくいのです。深くすると絶対圧が上がり、ボイルの法則で空気が縮んで水が入ります。',
  hints: ['コップの中には何が入っていますか？', '空気は押し縮められます。', '深く沈めると、空気の体積が減って水が入ります。'],
  terms: ['air', 'bubble', 'absolute'], compare: { k: 'd', min: 2 }
},
'M05-Q06': {
  view: '3D', scene: 'boat', tier: '中級',
  apparatus: '同じ粘土の塊と船',
  goal: '同じ200gの粘土を、浮く形にしてみよう。',
  controls: [AQ_S('shape', '粘土の形', ['丸い塊', '中空の船形'], 0)],
  fixed: '質量200g・粘土の密度2g/cm³・水1000kg/m³',
  read: v => {
    const boat = v.shape === '中空の船形' || v.shape === 1;
    return {
      rows: [{ label: '質量', value: '200', unit: 'g' }, { label: '押しのけられる水', value: boat ? '200cm³（船の外側）' : '100cm³（粘土の体積）' }, { label: '浮力', value: boat ? '1.96N' : '0.98N' }, { label: '重力', value: '1.96N' }],
      metric: boat ? 1 : 0, unit: '', tone: boat ? 'ok' : 'bad', note: boat ? '浮きます。' : '沈みます。'
    };
  },
  ok: v => v.shape === '中空の船形' || v.shape === 1,
  fail: () => '丸い塊は体積が小さく（100cm³）、押しのける水の重さが0.98Nで、自分の重さ1.96Nに足りません。形を変えて、押しのける体積を増やせないか試しましょう。',
  win: () => '浮力は押しのけた水の重さ。船形なら200cm³の水（1.96N）を押しのけられ、重さとつり合って浮きます。形を変えるだけで浮くのが「船」の知恵です。',
  hints: ['浮くか沈むかは、浮力と重さの比べ合いです。', '浮力は「押しのけた水の重さ」。', '押しのける体積が大きくなる船形にすると浮きます。'],
  terms: ['buoyancy', 'displacement', 'ship'], compare: { k: 'shape', min: 2 }
},
'M05-Q07': {
  view: '2D', scene: 'capillary2d', tier: '中級',
  apparatus: '細い管と太い管',
  goal: '水がより高く上がる管を選ぼう。',
  controls: [AQ_S('r', '管の半径', ['0.2mm', '0.5mm', '1.0mm'], 1)],
  fixed: '水の表面張力 0.0728N/m・よくぬれる管',
  read: v => {
    const r = [0.0002, 0.0005, 0.001][v.r], h = 2 * 0.0728 / (1000 * AQUA_G * r);
    return {
      rows: [{ label: '半径', value: ['0.2', '0.5', '1.0'][v.r], unit: 'mm' }, { label: '上がる高さ', value: aqF(h * 100, 1), unit: 'cm' }],
      metric: h, unit: 'm', tone: v.r === 0 ? 'ok' : '', note: v.r === 0 ? 'いちばん高く上がります。' : '細い管の方が高く上がります。'
    };
  },
  ok: v => v.r === 0,
  fail: () => '毛細管現象の上昇高さは半径に反比例します。3本の管で上がる高さを読み比べましょう。',
  win: () => 'h = 2γcosθ/(ρgr)。半径0.2mmで約7.4cm、1.0mmで約1.5cm。細いほど高く上がります。',
  hints: ['水は管の壁を伝って上がります（表面張力）。', '管が細いほど、その力が少ない水を支えられます。', '0.2mmの細い管がいちばん高く上がります。'],
  terms: ['capillary', 'surface-tension'], compare: { k: 'r', min: 2 }
},
'M05-Q08': {
  view: '3D', scene: 'balloon', tier: '上級',
  apparatus: '水中の風船',
  goal: '深く沈めたときの風船の大きさを観察しよう。',
  controls: [AQ_R('d', '沈める深さ', 0, 20, 2, 0, 'm')],
  fixed: '水面で1L・温度一定・膜の張力は無視',
  read: v => {
    const vol = 101.3 / (101.3 + 9.81 * v.d);
    return {
      rows: [{ label: '深さ', value: String(v.d), unit: 'm' }, { label: '絶対圧', value: aqF(101.3 + 9.81 * v.d, 0), unit: 'kPa' }, { label: '風船の体積', value: aqF(vol, 2), unit: 'L' }],
      metric: vol, unit: 'L', tone: v.d >= 10 ? 'ok' : '', note: v.d >= 10 ? '小さくなりました。' : '深くするともっと小さくなります。'
    };
  },
  ok: v => v.d >= 10,
  fail: () => 'もっと深く沈めて、体積の値がどう変わるか確かめましょう。',
  win: () => 'ボイルの法則：体積は絶対圧に反比例。深さ10mで約0.51L、20mで約0.34L。深いほど押し縮められます。',
  hints: ['深いほど水圧（絶対圧）が高いです。', '気体の体積は絶対圧に反比例します。', '深く沈めると風船は小さくなります。'],
  terms: ['balloon', 'bubble', 'absolute'], compare: { k: 'd', min: 2 }
},
'M05-Q09': {
  view: '3D', scene: 'piston', tier: '上級',
  apparatus: '面積1cm²と5cm²のピストン',
  goal: '小側を10cm押して、大側が2cm動くことを確かめよう。',
  controls: [AQ_R('x', '小側を押す距離', 2, 15, 1, 2, 'cm')],
  fixed: '小 1cm²・大 5cm²・水は非圧縮',
  read: v => {
    const out = v.x / 5;
    return {
      rows: [{ label: '小側の移動', value: aqF(v.x, 1), unit: 'cm' }, { label: '押し出した体積', value: aqF(v.x * 1, 1), unit: 'cm³' }, { label: '大側の移動', value: aqF(out, 2), unit: 'cm' }],
      metric: out, unit: 'cm', tone: Math.abs(out - 2) < 0.01 ? 'ok' : '', note: Math.abs(out - 2) < 0.01 ? 'ちょうど2cmです。' : '大側はもっと短く動きます。'
    };
  },
  ok: v => v.x === 10,
  fail: v => '体積が保存されるので、大側の移動 = 小側の移動 ×（1÷5）。' + v.x + 'cm押すと' + aqF(v.x / 5, 2) + 'cmです。押す距離を変えて、大側が2cmになる所を探しましょう。',
  win: () => '押し出した体積 10cm³ = 大側 5cm² × 2cm。力は5倍になりますが、動く距離は1/5。仕事（力×距離）は変わりません。',
  hints: ['水は縮まないので、押し出した体積は同じです。', '体積 = 面積 × 距離。', '10cm × 1cm² = 5cm² × 2cm。'],
  terms: ['piston', 'area'], compare: { k: 'x', min: 2 }
},
'M05-Q10': {
  view: '2D', scene: 'pressurecalc', tier: '上級',
  apparatus: '水圧の計算機',
  goal: '深さ3mのゲージ圧を求めよう（ρ=1000、g=10）。',
  controls: [AQ_R('d', '水深', 1, 5, 0.5, 1, 'm')],
  fixed: '淡水1000kg/m³・g=10m/s²・ゲージ圧（大気圧を含まない）',
  read: v => ({
    rows: [{ label: '水深', value: aqF(v.d, 1), unit: 'm' }, { label: '計算', value: '1000×10×' + aqF(v.d, 1), unit: '' }, { label: 'ゲージ圧', value: aqF(1000 * 10 * v.d / 1000, 0), unit: 'kPa' }],
    metric: 10 * v.d, unit: 'kPa', tone: v.d === 3 ? 'ok' : '', note: v.d === 3 ? '30kPaです。' : '条件は深さ3mです。'
  }),
  ok: v => v.d === 3,
  fail: v => 'P = ρgh に今の深さを入れると' + aqF(10 * v.d, 0) + 'kPaです。深さと圧力の関係を確かめて、問題の深さで計算し直しましょう。',
  win: () => 'P = ρgh = 1000×10×3 = 30000Pa = 30kPa。これは大気圧を含まないゲージ圧です。',
  hints: ['P = ρgh に数を入れます。', 'ρ=1000、g=10、h=3。', '1000×10×3 = 30000Pa = 30kPaです。'],
  terms: ['pressure', 'gauge'], compare: { k: 'd', min: 2 }
},

/* ================= M06 水の迷宮ビルダー ================= */
'M06-Q01': {
  view: '2D', scene: 'pipeboard', tier: '初級',
  apparatus: '水源から花への水路',
  goal: '水源🚰から花🌼まで、管をつないで水を届けよう。',
  board: { rows: 4, cols: 4, start: 0, goal: 15, mode: 'connect', solution: [1, 2, 3, 7, 11] },
  controls: [],
  fixed: 'タンクの水面は花より高い・管は縦横のみ',
  read: v => ({ rows: [{ label: 'つないだ管', value: String(v.pathNames || 0), unit: '本' }], metric: 1, unit: '', tone: '', note: '水源から花まで続く道を作ります。' }),
  ok: v => !!v.connected,
  fail: () => '道が途中で切れています。水源から花まで、縦横に続く管を置きましょう（ななめはつながりません）。',
  win: () => '供給水面より低い出口へ、連続した開いた経路ができました。水は高い方から低い方へ流れます。',
  hints: ['水は管の中を、途切れずにつながった道だけ通れます。', '水源から花まで、縦か横にとなりのマスへ進みます。', '遠回りでもよいので、途切れない1本の道を作ります。'],
  terms: ['pipe', 'flow'], compare: null
},
'M06-Q02': {
  view: '2D', scene: 'pipeboard', tier: '初級',
  apparatus: '曲がり角の管',
  goal: '曲がり管を回して、両側の管をつなごう。',
  board: { rows: 3, cols: 3, start: 0, goal: 8, mode: 'rotate', elbow: 4, solution: [4, 4, 4] },
  controls: [],
  fixed: '管の口は決まった向きにしか開かない',
  read: v => ({ rows: [{ label: '管の向き', value: String((v.dir || 0) * 90) + '°' }], metric: 1, unit: '', tone: '', note: '曲がり管の向きを変えてみましょう。' }),
  ok: v => !!v.rotated,
  fail: () => '曲がり管の口が、両側の管の口と向かい合っていません。90°ずつ回して合わせましょう。',
  win: () => '管は隣り合う開口どうしが向かい合って初めてつながります。向きを合わせると水が流れます。',
  hints: ['管の口は、決まった向きにしか開いていません。', '曲がり管を回すと、つながる方向が変わります。', '両側の管の口に向くように回しましょう。'],
  terms: ['pipe'], compare: null
},
'M06-Q03': {
  view: '2D', scene: 'pipeboard', tier: '初級',
  apparatus: '二つの畑への分岐',
  goal: 'T字の分岐を置いて、2つの畑へ水を分けよう。',
  board: { rows: 3, cols: 5, start: 0, goals: [8, 14], mode: 'place', piece: 'T', pre: [1, 2, 3, 4], solution: [9] },
  controls: [],
  fixed: '水源は1本・同じ高さの2つの畑',
  read: v => ({ rows: [{ label: '届いた畑', value: String(v.reached || 0), unit: '/2' }], metric: 1, unit: '', tone: '', note: '2つの畑の両方へ届くようにします。' }),
  ok: v => v.reached === 2,
  fail: () => '片方の畑にしか届いていません。T字の分岐を置いて、流れを2方向に分けましょう。',
  win: () => 'T字管は1本の流れを2方向に分けます。分岐の条件が同じなら、それぞれの畑へ水が届きます。',
  hints: ['1本の管から2方向へ分けるには分岐が必要です。', 'T字の部品を、水源の通り道に置きます。', '分かれた先が、両方の畑につながるようにします。'],
  terms: ['branch', 'pipe'], compare: null
},
'M06-Q04': {
  view: '2D', scene: 'pipeboard', tier: '中級',
  apparatus: '逆向きの逆止弁',
  goal: '水を左から右へ流せるように、逆止弁の向きを直そう。',
  board: { rows: 2, cols: 5, start: 0, goal: 9, mode: 'valve', cell: 2, solution: [2] },
  controls: [],
  fixed: '水は左から右へ流したい',
  read: v => ({ rows: [{ label: '弁の向き', value: v.dir === 1 ? '左→右' : '右→左' }], metric: 1, unit: '', tone: '', note: '弁の向きを確かめましょう。' }),
  ok: v => v.dir === 1,
  fail: () => '逆止弁は矢印の向きにしか水を通しません。今は右→左なので、左からの水は止められています。',
  win: () => '逆止弁は一方向だけ通します。左→右に向けると、水は流れ、逆流は防げます。',
  hints: ['逆止弁には「通す向き」があります。', '今は逆向きなので、水が止まっています。', '左から右へ通す向きに回します。'],
  terms: ['checkvalve', 'pipe'], compare: null
},
'M06-Q05': {
  view: '2D', scene: 'pipecalc2d', tier: '中級',
  apparatus: '長さの違う3本の管',
  goal: '同じ水頭で、いちばん多く流れる管を選ぼう。',
  controls: [AQ_S('len', '管の長さ', ['2m', '5m', '8m'], 1)],
  fixed: '太さ・曲がり数・高低差は同じ',
  read: v => {
    const L = [2, 5, 8][v.len], q = 3 / (1 + 0.15 * L);
    return {
      rows: [{ label: '管の長さ', value: String(L), unit: 'm' }, { label: '流れにくさ（損失）', value: aqF(0.15 * L, 2), unit: '相対' }, { label: '流量', value: aqF(q, 2), unit: 'L/s' }],
      metric: q, unit: 'L/s', tone: L === 2 ? 'ok' : '', note: L === 2 ? 'いちばん多く流れます。' : '短い管の方が多く流れます。'
    };
  },
  ok: v => v.len === 0,
  fail: () => '同じ水頭なら、管が長いほど摩擦で失うエネルギーが増え、流量は減ります。3本を切り替えて流量を比べましょう。',
  win: () => '長い管ほど摩擦損失が大きく、流量が減ります。2mの管がいちばん多く流れます。',
  hints: ['水頭が同じでも、途中で失われる分があります。', '管が長いほど損失は大きくなります。', 'いちばん短い2mの管です。'],
  terms: ['resistance', 'pipe', 'flow'], compare: { k: 'len', min: 2 }
},
'M06-Q06': {
  view: '2D', scene: 'hillroute2d', tier: '中級',
  apparatus: '山を越える水路',
  goal: 'ポンプも充水もなしで、水面2mから出口1mへ水を流そう。',
  controls: [AQ_S('route', '経路の選び方', ['山を越える空の管', '山を避けて水面下の経路'], 0)],
  fixed: '山の高さ3m・水面2m・出口1m',
  read: v => ({
    rows: [{ label: '山の高さ', value: '3', unit: 'm' }, { label: '水面', value: '2', unit: 'm' }, { label: '選んだ経路', value: v.route === 0 ? '山越え' : '山を避ける' }],
    metric: v.route === 0 ? 0 : 1, unit: '', tone: v.route === 1 ? 'ok' : 'bad', note: v.route === 1 ? '水が流れます。' : '空の管では山を越えられません。'
  }),
  ok: v => v.route === 1,
  fail: () => '空の管では、水は水面2mより高い3mの山を越えられません。もう一方の経路を試して、水が流れるか確かめましょう。',
  win: () => '空の管では水は自分の水面より高くは上がれません。山を避けて水面下の経路にすると、高低差1mで流れます（山越えは充水したサイフォンが必要）。',
  hints: ['水は、自分の水面より高い所へは自力で上がれません。', '山は3m、水面は2mです。', '山を避けて、水面より低い所を通る経路を選びます。'],
  terms: ['head', 'siphon', 'pipe'], compare: { k: 'route', min: 2 }
},
'M06-Q07': {
  view: '2D', scene: 'colorpipe', tier: '中級',
  apparatus: '青と赤の独立水路',
  board: { rows: 4, cols: 4, start: 0, goal: 15, mode: 'color', solution: [4, 8, { i: 7, paint: 'red' }, { i: 11, paint: 'red' }] },
  goal: '青い水は青い出口、赤い水は赤い出口へ。混ざらない2本の道を作ろう。',
  controls: [],
  fixed: '管は重ねられない・途中で合流禁止',
  read: v => ({ rows: [{ label: '青', value: v.blue ? '接続' : '未接続' }, { label: '赤', value: v.red ? '接続' : '未接続' }], metric: 1, unit: '', tone: v.blue && v.red ? 'ok' : '', note: '2本の道を別々に作ります。' }),
  ok: v => !!v.blue && !!v.red,
  fail: (v, r) => ((r && r.blue) ? '赤' : '青') + 'の道がまだつながっていません。色を切り替えて、入口から同じ色の出口まで引きます。',
  win: () => '合流した流路では流体が混ざります。独立した2本の経路なら、色も性質も保ったまま届けられます。',
  hints: ['管は1マスに1本しか重ねられません。', '青と赤で、別々の道を作ります。', '入口と出口の色を確かめ、交わらないように引きます。'],
  terms: ['mixing', 'branch', 'pipe'], compare: null
},
'M06-Q08': {
  view: '2D', scene: 'branch2d', tier: '上級',
  apparatus: '左右に分かれる水流',
  goal: '右はそのまま、左だけ流量を下げよう。',
  controls: [AQ_R('l', '左の調整弁', 0, 100, 5, 100, '%'), AQ_R('r', '右の調整弁', 0, 100, 5, 100, '%')],
  fixed: '同じタンクから同じ高さへ・右は全開のまま',
  read: v => ({
    rows: [{ label: '左の流量', value: aqF(0.05 * v.l, 2), unit: 'L/s' }, { label: '右の流量', value: aqF(0.05 * v.r, 2), unit: 'L/s' }],
    metric: 0.05 * v.l, unit: 'L/s', tone: v.l <= 30 && v.r >= 80 ? 'ok' : '', note: v.l <= 30 && v.r >= 80 ? '左だけ下がりました。' : '左だけを絞ります。'
  }),
  ok: v => v.l <= 30 && v.r >= 80,
  fail: () => '左の弁を絞ると左だけ流量が減ります。右はそのまま（全開）にして、左右の値を読み比べましょう。',
  win: () => '分岐でも、片側の抵抗を増やせばそちらの流量が減ります。左を絞り、右は全開に保つと、右の流れはそのままです。',
  hints: ['左右は別々の弁で調整できます。', '流量を下げたいのは左だけです。', '左を30%以下、右は80%以上にします。'],
  terms: ['valve', 'branch', 'resistance'], compare: { k: 'l', min: 2 }
},
'M06-Q09': {
  view: '2D', scene: 'pump2d', tier: '上級',
  apparatus: '高台の貯水槽へのポンプ',
  goal: '水面差3mと管路損失1.2mを上回るポンプ水頭を選ぼう。',
  controls: [AQ_R('head', 'ポンプの水頭', 0, 6, 0.5, 0, 'm')],
  fixed: '供給水面1m・受け側水面4m・損失1.2m',
  read: v => {
    const need = 3 + 1.2, margin = v.head - need;
    return {
      rows: [{ label: '水面差', value: '3', unit: 'm' }, { label: '管路損失', value: '1.2', unit: 'm' }, { label: '必要な水頭', value: '4.2', unit: 'm' }, { label: '余裕', value: aqF(margin, 1), unit: 'm' }],
      metric: margin, unit: 'm', tone: margin > 0.2 ? 'ok' : 'bad', note: margin > 0.2 ? '水を送れます。' : 'まだ足りません。'
    };
  },
  ok: v => v.head >= 4.5,
  fail: v => '水面差3mに管路損失1.2mを足した分が、押し上げる必要のある水頭です。ポンプ' + aqF(v.head, 1) + 'mではまだ足りません。ポンプ水頭を上げて、余裕が出るか確かめましょう。',
  win: v => 'ポンプ水頭' + aqF(v.head, 1) + 'm > 水面差3m＋損失1.2m。余裕があるので安定して送れます。',
  hints: ['ポンプは「水面差」に加えて「管路の損失」も押し上げます。', '必要なのは3＋1.2＝4.2m。', '4.5m以上のポンプを選びます。'],
  terms: ['pump', 'head', 'resistance'], compare: { k: 'head', min: 2 }
},
'M06-Q10': {
  view: '2D', scene: 'pipeboard', tier: '上級',
  apparatus: '街の水道網',
  goal: '3つの家へ、2本までの枝管と逆止弁で給水しよう。',
  board: { rows: 4, cols: 5, start: 0, goals: [4, 9, 14], mode: 'network', valve: 2, solution: [2, 1, 3] },
  controls: [],
  fixed: '供給枝管は2本まで・全ての家に接続・逆流防止',
  read: v => ({ rows: [{ label: '届いた家', value: String(v.reached || 0), unit: '/3' }, { label: '枝管', value: String(v.branches || 0), unit: '本' }], metric: 1, unit: '', tone: '', note: '条件をすべて満たすと完成です。' }),
  ok: v => v.reached === 3 && v.branches <= 2 && v.valveOk,
  fail: () => '3つの条件（全部の家・枝管2本まで・逆流防止）を同時に満たす必要があります。',
  win: () => '1本の枝管を分岐して各家へつなぎ、供給向きの逆止弁を入れると、すべての家へ一方向に給水できます。',
  hints: ['家は3つ、枝管は2本までです。', '1本の枝管から分岐すれば、2本で3軒に届きます。', '逆止弁は供給の向き（水源→家）に合わせます。'],
  terms: ['branch', 'checkvalve', 'pipe'], compare: null
},

/* ================= M07 水中いきもの探検 ================= */
'M07-Q01': {
  view: '3D', scene: 'sub', tier: '初級',
  apparatus: '水面近くのクラゲを探す',
  goal: 'クラゲのいる深さまで探査機を動かそう。',
  controls: [AQ_R('d', '探査機の深度', 0, 20, 1, 20, 'm')],
  fixed: 'クラゲは水面近くにいる設定',
  read: v => ({
    rows: [{ label: '深度', value: String(v.d), unit: 'm' }, { label: '水圧', value: aqF(v.d * 10, 0), unit: 'kPa' }, { label: 'クラゲ', value: v.d <= 3 ? '見つかった' : 'まだ見えない' }],
    metric: v.d, unit: 'm', tone: v.d <= 3 ? 'ok' : '', note: v.d <= 3 ? 'クラゲを発見しました。' : 'もっと浅い所です。'
  }),
  ok: v => v.d <= 3,
  fail: v => '今は' + v.d + 'mで、クラゲはまだ見えていません。水面に近いほど浅くなります。深度を上げて、見つかる所を探しましょう。',
  win: () => '水面近くは光が届き、浅い海の生き物が多くいます。深度2mあたりでクラゲを発見できました。',
  hints: ['クラゲは「水面近く」にいる設定です。', '深度を小さくすると浅くなります。', '3m以浅まで上げてみましょう。'],
  terms: ['submersible', 'depth'], compare: { k: 'd', min: 2 }
},
'M07-Q02': {
  view: '3D', scene: 'fish', tier: '初級',
  apparatus: '浮き袋を持つ魚',
  goal: '浮力と重力がつり合う浮き袋の量を探そう。',
  controls: [AQ_R('v', '浮き袋の空気', 0, 0.6, 0.05, 0, 'L')],
  fixed: '魚の体積2.8L・質量3kg・水1000kg/m³',
  read: v => {
    const buoy = (2.8 + v.v) * AQUA_G, weight = 3 * AQUA_G, net = buoy - weight;
    return {
      rows: [{ label: '浮力', value: aqF(buoy, 1), unit: 'N' }, { label: '重力', value: aqF(weight, 1), unit: 'N' }, { label: '差（上向き＋）', value: aqF(net, 1), unit: 'N' }],
      metric: net, unit: 'N', tone: Math.abs(net) <= 1 ? 'ok' : '', note: Math.abs(net) <= 1 ? 'つり合っています（中性浮力）。' : net < 0 ? '沈みます。' : '浮き上がります。'
    };
  },
  ok: v => Math.abs((2.8 + v.v) * AQUA_G - 3 * AQUA_G) <= 1,
  fail: v => {
    const net = (2.8 + v.v) * AQUA_G - 3 * AQUA_G;
    return net < 0 ? '浮力が' + aqF(-net, 1) + 'N足りず、沈みます。浮き袋を少し増やしましょう。' : '浮力が' + aqF(net, 1) + 'N大きく、浮き上がります。浮き袋を減らしましょう。';
  },
  win: v => '浮き袋' + aqF(v.v, 2) + 'Lで浮力と重力がほぼつり合い、中性浮力になります。魚は浮き袋で微調整して深さを保ちます。',
  hints: ['浮くか沈むかは、浮力と重力の差です。', '浮き袋の空気は体積を増やし、浮力を大きくします。', '約0.2Lでつり合います。'],
  terms: ['buoyancy', 'density', 'ballast'], compare: { k: 'v', min: 2 }
},
'M07-Q03': {
  view: '2D', scene: 'light2d', tier: '初級',
  apparatus: '深さと光の強さ',
  goal: '深くなるほど光が弱くなることを確かめよう。',
  controls: [AQ_R('d', '深度', 0, 200, 10, 0, 'm')],
  fixed: '表層の光を100%・減衰係数0.04/m',
  read: v => {
    const light = 100 * Math.exp(-0.04 * v.d);
    return {
      rows: [{ label: '深度', value: String(v.d), unit: 'm' }, { label: '光の強さ', value: aqF(light, 1), unit: '%（表層=100）' }],
      metric: light, unit: '%', tone: v.d >= 100 ? 'ok' : '', note: light < 10 ? 'ずいぶん暗くなりました。' : 'まだ明るいです。'
    };
  },
  ok: v => v.d >= 100,
  fail: () => 'もっと深く進めて、光が大きく弱ることを確かめましょう。',
  win: v => '水中では光が吸収・散乱され、指数関数的に弱まります。' + v.d + 'mで約' + aqF(100 * Math.exp(-0.04 * v.d), 1) + '%。深い所が暗い理由です。',
  hints: ['水は光を吸収します。', '深さとともに急に暗くなります。', '100mでは約2%まで落ちます。'],
  terms: ['light'], compare: { k: 'd', min: 2 }
},
'M07-Q04': {
  view: '3D', scene: 'creature', tier: '中級',
  apparatus: '深海の生き物と気体の空間',
  goal: '深い所で気体の空間がどうなるか観察しよう。',
  controls: [AQ_R('d', '深度', 0, 300, 25, 0, 'm')],
  fixed: '気体1L（水面）・温度一定',
  read: v => {
    const vol = 101.3 / (101.3 + 9.81 * v.d);
    return {
      rows: [{ label: '深度', value: String(v.d), unit: 'm' }, { label: '絶対圧', value: aqF(101.3 + 9.81 * v.d, 0), unit: 'kPa' }, { label: '気体の体積', value: aqF(vol, 3), unit: 'L' }],
      metric: vol, unit: 'L', tone: v.d >= 150 ? 'ok' : '', note: v.d >= 150 ? 'ほとんど潰れています。' : '深くするとさらに小さくなります。'
    };
  },
  ok: v => v.d >= 150,
  fail: () => 'もっと深く進めて、気体がどれだけ小さくなるか見ましょう。',
  win: () => '深海では絶対圧が非常に高く、気体はごく小さく圧縮されます。だから多くの深海生物は大きな気体空間を持ちません。',
  hints: ['深海は水圧が非常に高いです。', '気体は圧力で押し縮められます。', '150m以上で体積が大きく減ることを確かめます。'],
  terms: ['bubble', 'absolute', 'oxygen'], compare: { k: 'd', min: 2 }
},
'M07-Q05': {
  view: '3D', scene: 'turtle', tier: '中級',
  apparatus: 'ウミガメの浮上',
  goal: '呼吸のために向かう場所へ、ウミガメを導こう。',
  controls: [AQ_S('d', '向かう深さ', ['海面（0m）', '10m', '30m'], 2)],
  fixed: 'ウミガメは肺呼吸',
  read: v => {
    const d = [0, 10, 30][v.d];
    return {
      rows: [{ label: '向かう深さ', value: String(d), unit: 'm' }, { label: '呼吸', value: d === 0 ? 'できる' : 'できない' }],
      metric: d, unit: 'm', tone: d === 0 ? 'ok' : 'bad', note: d === 0 ? '海面で呼吸できます。' : '水中では呼吸できません。'
    };
  },
  ok: v => v.d === 0,
  fail: () => 'ウミガメは肺呼吸の爬虫類です。水中で空気を吸えるか考えて、向かう深さを選び直しましょう。',
  win: () => 'ウミガメは肺呼吸なので、定期的に海面へ上がって空気を吸います。',
  hints: ['ウミガメは魚ではありません。', '肺で空気を吸います。', '海面（0m）へ向かわせます。'],
  terms: ['turtle', 'oxygen'], compare: { k: 'd', min: 2 }
},
'M07-Q06': {
  view: '2D', scene: 'current2d', tier: '中級',
  apparatus: '海流に流されるプランクトン',
  goal: '海流に運ばれる距離を観察しよう。',
  controls: [AQ_R('t', '流された時間', 0, 10, 1, 0, '秒')],
  fixed: '右向きの海流 2m/s・プランクトンはほぼ流れに従う',
  read: v => ({
    rows: [{ label: '海流', value: '2', unit: 'm/s（右）' }, { label: '時間', value: String(v.t), unit: '秒' }, { label: '運ばれた距離', value: aqF(2 * v.t, 0), unit: 'm' }],
    metric: 2 * v.t, unit: 'm', tone: 2 * v.t >= 16 ? 'ok' : '', note: 2 * v.t >= 16 ? '大きく流されました。' : 'まだ短い時間です。'
  }),
  ok: v => 2 * v.t >= 16,
  fail: () => 'もっと長い時間流して、運ばれる距離がどう変わるか見ましょう。',
  win: () => '移動距離 = 流速 × 時間。2m/sで8秒なら16m。プランクトンの移動は海流の影響を強く受けます。',
  hints: ['プランクトンは自分で泳ぐのが苦手です。', '海流の速さ×時間だけ流されます。', '8秒以上で16m以上流されます。'],
  terms: ['current'], compare: { k: 't', min: 2 }
},
'M07-Q07': {
  view: '2D', scene: 'density2d', tier: '中級',
  apparatus: '淡水と海水に沈めた探査機',
  goal: '同じ体積の探査機で、浮力が大きい方を確かめよう。',
  controls: [AQ_S('water', '沈める水', ['淡水', '海水'], 0)],
  fixed: '探査機の体積0.01m³・完全に沈める',
  read: v => {
    const rho = v.water === '海水' || v.water === 1 ? 1025 : 1000, f = rho * AQUA_G * 0.01;
    return {
      rows: [{ label: '水の密度', value: String(rho), unit: 'kg/m³' }, { label: '体積', value: '0.01', unit: 'm³' }, { label: '浮力', value: aqF(f, 2), unit: 'N' }],
      metric: f, unit: 'N', tone: v.water === '海水' || v.water === 1 ? 'ok' : '', note: (v.water === '海水' || v.water === 1) ? '海水の方が大きいです。' : '淡水の値です。'
    };
  },
  ok: v => v.water === '海水' || v.water === 1,
  fail: () => '今は淡水の値です。もう一方の水に切り替えて、同じ体積で浮力を比べましょう。',
  win: () => 'アルキメデスの原理：浮力 = 押しのけた液体の重さ = ρgV。密度の大きい海水の方が浮力が大きいです（100.5N vs 98.1N）。',
  hints: ['浮力は「押しのけた水の重さ」。', '海水は密度が大きいです。', '同じ体積なら海水の方が浮力が大きくなります。'],
  terms: ['buoyancy', 'displacement', 'density'], compare: { k: 'water', min: 2 }
},
'M07-Q08': {
  view: '2D', scene: 'route2d', tier: '上級',
  apparatus: '深海カメラの撮影深度',
  goal: '生息範囲200〜400mと耐圧3000kPaの両方を満たす深度を選ぼう。',
  controls: [AQ_S('d', '撮影深度', ['100m', '250m', '350m'], 0)],
  fixed: '水圧10kPa/m・許容差圧3000kPa',
  read: v => {
    const d = [100, 250, 350][v.d], p = d * 10, inRange = d >= 200 && d <= 400, okP = p <= 3000;
    return {
      rows: [{ label: '深度', value: String(d), unit: 'm' }, { label: '水圧', value: String(p), unit: 'kPa' }, { label: '生息範囲', value: inRange ? '内' : '外' }, { label: '耐圧', value: okP ? '内' : '超過' }],
      metric: p, unit: 'kPa', tone: inRange && okP ? 'ok' : 'bad', note: inRange && okP ? '条件を満たします。' : 'どちらかが外れています。'
    };
  },
  ok: v => [100, 250, 350][v.d] === 250,
  fail: v => {
    const d = [100, 250, 350][v.d];
    return d === 100 ? '100mは生息範囲200〜400mの外です。' : '350mは水圧3500kPaで耐圧3000kPaを超えます。';
  },
  win: () => '250mだけが生息範囲200〜400mに入り、水圧2500kPaが耐圧3000kPa以内です。',
  hints: ['条件は2つ：生き物がいる深さと、機体が耐えられる圧力。', '200〜400mの範囲をまず絞ります。', '250mなら2500kPaで両方合格です。'],
  terms: ['submersible', 'pressure-difference'], compare: { k: 'd', min: 2 }
},
'M07-Q09': {
  view: '2D', scene: 'current2d', tier: '上級',
  apparatus: '海流の中の探査機',
  goal: '海流に流されず、海底に対して止まっている状態を作ろう。',
  controls: [AQ_R('v', '水に対する探査機の速度', -3, 3, 0.5, 0, 'm/s（左が−）')],
  fixed: '右向きの海流 2m/s',
  read: v => {
    const ground = v.v + 2;
    return {
      rows: [{ label: '海流', value: '+2', unit: 'm/s（右）' }, { label: '機体（水に対して）', value: aqF(v.v, 1), unit: 'm/s' }, { label: '海底に対する速さ', value: aqF(ground, 1), unit: 'm/s' }],
      metric: ground, unit: 'm/s', tone: ground === 0 ? 'ok' : '', note: ground === 0 ? '止まって見えます。' : ground > 0 ? '右へ流されています。' : '左へ進んでいます。'
    };
  },
  ok: v => v.v === -2,
  fail: v => '海底に対する速度 = 機体の速度 + 海流。' + aqF(v.v, 1) + ' + 2 = ' + aqF(v.v + 2, 1) + 'm/s。機体の速度を変えて、この値が0になる所を探しましょう。',
  win: () => 'ベクトルの和：−2 + 2 = 0。水に対して左へ2m/s進むと、右向き2m/sの海流と打ち消し合って止まって見えます。',
  hints: ['速度は向きも含めて足し算します。', '海流は右へ2m/s。', '左へ2m/s進めば、海底から見て0になります。'],
  terms: ['current', 'submersible'], compare: { k: 'v', min: 2 }
},
'M07-Q10': {
  view: '2D', scene: 'route2d', tier: '上級',
  apparatus: '深海生態系の撮影計画',
  goal: '観察帯400〜600mと必要耐圧（水圧×1.2、上限6000kPa）を満たす深度を選ぼう。',
  controls: [AQ_S('d', '撮影深度', ['350m', '450m', '550m'], 0)],
  fixed: '水圧10kPa/m・必要耐圧＝水圧×1.2・許容6000kPa',
  read: v => {
    const d = [350, 450, 550][v.d], need = d * 12;
    return {
      rows: [{ label: '深度', value: String(d), unit: 'm' }, { label: '必要耐圧（×1.2）', value: String(need), unit: 'kPa' }, { label: '観察帯', value: d >= 400 && d <= 600 ? '内' : '外' }, { label: '耐圧', value: need <= 6000 ? '内' : '超過' }],
      metric: need, unit: 'kPa', tone: d === 450 ? 'ok' : 'bad', note: d === 450 ? '条件を満たします。' : 'どちらかが外れています。'
    };
  },
  ok: v => [350, 450, 550][v.d] === 450,
  fail: v => {
    const d = [350, 450, 550][v.d];
    return d === 350 ? '350mは観察帯400〜600mの外です。' : '550mは必要耐圧6600kPaで6000kPaを超えます。';
  },
  win: () => '450m：観察帯内、必要耐圧450×10×1.2＝5400kPa ≤ 6000kPa。両方の条件を満たす唯一の候補です。',
  hints: ['観察帯は400〜600mです。', '必要耐圧は水圧の1.2倍。', '450mなら5400kPaで両方合格です。'],
  terms: ['submersible', 'pressure-difference'], compare: { k: 'd', min: 2 }
}
};

if (typeof module !== 'undefined' && module.exports) module.exports = { AQUA_SPECS };
