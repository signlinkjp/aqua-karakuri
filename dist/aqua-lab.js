/* AQUA KARAKURI No.005 — 問題ラボ（装置UI・観測・判定・演出）
 * 操作 → 測定 → 確かめる → 成功／失敗分析まで。盤面は AQ_BOARD の純粋ロジック。
 */
(function () {
  const LAB = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d) => (typeof aqF === 'function' ? aqF(n, d) : String(n));
  LAB.has = id => !!AQUA_SPECS[id];
  function specOf(q) { const s = AQUA_SPECS[q.id]; if (s) s.id = q.id; return s; }
  function initialValues(spec) { const v = {}; spec.controls.forEach(c => v[c.k] = c.type === 'range' ? Number(c.value) : c.value); return v; }

  function controlsMarkup(spec) {
    return spec.controls.map(c => {
      if (c.type === 'range') {
        return '<label class="aq-ctl"><span class="aq-ctl-name">' + esc(c.label) + '</span>' +
          '<span class="aq-ctl-num"><output data-out="' + c.k + '">' + c.value + '</output><i>' + esc(c.unit) + '</i></span>' +
          '<input type="range" data-ctl="' + c.k + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + c.value + '" aria-label="' + esc(c.label) + '"></label>';
      }
      return '<div class="aq-ctl aq-ctl-seg"><span class="aq-ctl-name">' + esc(c.label) + '</span><div class="aq-seg" role="group" aria-label="' + esc(c.label) + '">' +
        c.options.map((o, i) => '<button type="button" data-sel="' + c.k + '" data-idx="' + i + '" class="' + (i === c.value ? 'on' : '') + '" aria-pressed="' + (i === c.value) + '">' + esc(o) + '</button>').join('') + '</div></div>';
    }).join('');
  }
  function hudMarkup(r) {
    return '<div class="aq-readout ' + (r.tone || '') + '" role="status">' +
      r.rows.map(row => '<div class="aq-row"><span>' + esc(row.label) + '</span><b>' + esc(row.value) + (row.unit ? ' <i>' + esc(row.unit) + '</i>' : '') + '</b></div>').join('') +
      (r.note ? '<p class="aq-note">' + esc(r.note) + '</p>' : '') + '</div>';
  }

  function boardMarkup(spec, st) {
    const b = spec.board, n = b.rows * b.cols;
    let cells = '';
    for (let i = 0; i < n; i++) {
      const isStart = i === b.start, isGoal = b.goal === i || (b.goals && b.goals.indexOf(i) >= 0);
      let icon = '', cls = '', aria = '空き';
      if (isStart) { icon = '🚰'; cls = 'start'; aria = '水源'; }
      else if (isGoal) { icon = b.goals && b.goals.length === 3 ? '🏠' : '🌼'; cls = 'goal'; aria = 'ゴール'; }
      else if (b.mode === 'rotate' && i === b.elbow) { icon = ['╝', '╗', '╔', '╚'][st.dir]; cls = 'elbow'; aria = '曲がり管'; }
      else if (b.mode === 'valve' && i === b.cell) { icon = st.valveDir ? '▶' : '◀'; cls = 'valve'; aria = '逆止弁'; }
      else if (b.mode === 'network' && i === b.valve) { icon = st.valveDir ? '▶' : '◀'; cls = 'valve'; aria = '逆止弁'; }
      else if (st.cells[i]) { icon = '┼'; cls = 'pipe'; aria = '管'; }
      else if (st.placed[i]) { icon = '┳'; cls = 'pipe'; aria = 'T字分岐'; }
      else if ((b.pre || []).indexOf(i) >= 0) { icon = '┼'; cls = 'pipe pre'; aria = '管（固定）'; }
      cells += '<button type="button" class="pb-cell ' + cls + '" data-pb="' + i + '" aria-label="' + aria + '">' + (icon || '') + '</button>';
    }
    return '<div class="pipeboard" style="grid-template-columns:repeat(' + b.cols + ',1fr)">' + cells + '</div>' +
      '<p class="aq-hintline">' + (b.mode === 'rotate' ? '曲がり管をタップして90°ずつ回します。' : b.mode === 'valve' ? '逆止弁をタップして向きを変えます。' : b.mode === 'place' ? 'T字を置くマスをタップします。' : b.mode === 'network' ? '管を置き、逆止弁の向きも合わせます。' : '管を置くマスをタップします（もう一度で取り外し）。') + '</p>';
  }
  function colorMarkup(st) {
    const tokens = { blue: '🔵', red: '🔴' };
    return '<div class="row aq-paint"><button type="button" data-paint="blue" aria-pressed="true">青い管</button><button type="button" data-paint="red" aria-pressed="false">赤い管</button></div>' +
      '<div class="grid challenge-grid">' + Array.from({ length: 16 }, (_, i) => {
        const owner = st.paths.blue.has(i) ? 'blue' : st.paths.red.has(i) ? 'red' : null;
        const fixed = [0, 3, 12, 15].indexOf(i) >= 0;
        return '<button type="button" data-color-cell="' + i + '" ' + (fixed ? 'disabled' : '') + ' aria-pressed="' + !!owner + '">' + (fixed ? ({ 0: '🔵', 3: '🔴', 12: '💧', 15: '🌺' }[i]) : (owner ? tokens[owner] : '・')) + '</button>';
      }).join('') + '</div><p class="aq-hintline">色を選んで、入口から同じ色の出口まで引きます。</p>';
  }

  LAB.markup = function (q) {
    const spec = specOf(q);
    if (!spec) return '';
    const st = spec.board ? AQ_BOARD.create(spec) : null;
    const r0 = spec.read(initialValues(spec));
    const isBoard = !!spec.board;
    const stage = isBoard
      ? (spec.scene === 'colorpipe' ? colorMarkup(st) : boardMarkup(spec, st))
      : (spec.view === '3D' ? '<canvas class="aq-canvas" aria-label="' + esc(spec.apparatus) + 'の3Dモデル"></canvas><span class="aq-drag">ドラッグで回転</span>' : '<div class="aq-svgwrap">' + (AQUA_2D[spec.scene] ? AQUA_2D[spec.scene](spec, initialValues(spec), r0) : '') + '</div>');
    return '<div class="aq-lab" data-aq="' + q.id + '" data-view="' + spec.view + '">' +
      '<div class="aq-head"><span class="chip">' + q.id + '</span><span class="chip">' + spec.tier + '</span><span class="chip ' + (spec.view === '3D' ? 'three' : '') + '">' + spec.view + '</span>' +
      '<b class="aq-apparatus">' + esc(spec.apparatus) + '</b></div>' +
      '<p class="aq-goal"><span aria-hidden="true">🎯</span> ' + esc(spec.goal) + '</p>' +
      (q.options && q.options.length ? '<details class="aq-predict"><summary>さきに予想する（選択式）</summary><div class="aq-opts">' +
        q.options.map((o, i) => '<button type="button" data-predict="' + i + '">' + esc(o) + '</button>').join('') +
        '</div><p class="aq-predict-msg" role="status">予想を選ぶと、正誤と一言解説が出ます。操作して確かめてからでもOK。</p></details>' : '') +
      (spec.fixed ? '<p class="aq-fixed">' + esc(spec.fixed) + '</p>' : '') +
      '<div class="aq-stage">' + stage + '</div>' +
      (isBoard ? '<div class="aq-readout" data-board-hud>' + boardHudText(spec, AQ_BOARD.result(st)) + '</div>' : hudMarkup(r0)) +
      (spec.controls.length ? '<div class="aq-controls">' + controlsMarkup(spec) + '</div>' : '') +
      '<div class="aq-progress"><span class="aq-cmp" data-cmp></span></div>' +
      '<div class="aq-actions"><button id="aq-check" class="primary">確かめる</button><button id="aq-hint">ヒント：観察 0/3</button><button id="aq-answer">正解と解説</button><button id="aq-retry">再挑戦</button></div>' +
      '<div id="aq-notice" class="message" role="status">装置を操作して、測定値を観察しよう。</div>' +
      '<div id="aq-result" class="aq-result" hidden></div>' +
      '</div>';
  };

  LAB.bind = function (q, onSuccess, notice) {
    const spec = specOf(q);
    const root = document.querySelector('.aq-lab');
    if (!spec || !root) return;
    const $ = s => root.querySelector(s);
    const isBoard = !!spec.board;
    const st = LAB.state = {
      q, spec, v: initialValues(spec), board: isBoard ? AQ_BOARD.create(spec) : null,
      obs: {}, maxDiff: 0, tries: 0, hint: 0, three: null, touched: false
    };
    // 初期状態も「1つの観測」として記録する（比べる問題で、動かした値と初期値を比較できる）
    spec.controls.forEach(c => { st.obs[c.k] = new Set([String(st.v[c.k])]); });
    let live = spec.read(st.v);
    if (isBoard) Object.assign(live, AQ_BOARD.result(st.board));
    let r = live;

    const countCompare = () => (!spec.compare || !st.obs[spec.compare.k]) ? 0 : st.obs[spec.compare.k].size;
    const gate = () => AQ_GATE.gate(spec, { v: st.v, obs: st.obs, maxDiff: st.maxDiff, touched: st.touched });
    const record = k => {
      st.touched = true;
      if (!st.obs[k]) st.obs[k] = new Set();
      st.obs[k].add(String(st.v[k]));
      if (spec.requireUnequal) { const a = Number(st.v.l), b = Number(st.v.r); st.maxDiff = Math.max(st.maxDiff, Math.abs(a - b)); }
    };
    const draw2D = () => {
      if (isBoard || spec.view !== '2D') return;
      const wrap = $('.aq-svgwrap');
      if (wrap && AQUA_2D[spec.scene]) wrap.innerHTML = AQUA_2D[spec.scene](spec, st.v, r);
    };
    const refresh = () => {
      live = spec.read(st.v);
      if (isBoard) { Object.assign(live, AQ_BOARD.result(st.board)); renderBoard(); }
      else { live.ok = !!spec.ok(st.v, live); }
      r = live;
      if (!isBoard) { const hud = $('.aq-readout'); if (hud) hud.outerHTML = hudMarkup(r); }
      else { const bh = $('[data-board-hud]'); if (bh) bh.innerHTML = boardHudText(spec, r); }
      const cmp = $('[data-cmp]');
      if (cmp) {
        if (spec.compare) {
          const need = spec.compare.min || 2, n = countCompare();
          const label = (spec.controls.find(c => c.k === spec.compare.k) || {}).label || '条件';
          cmp.textContent = '比較 ' + Math.min(n, need) + '/' + need + '：' + label + 'を変えて観察';
          cmp.className = 'aq-cmp' + (n >= need ? ' ok' : '');
        } else if (spec.requireUnequal) {
          cmp.textContent = '左右差の観察 ' + Math.round(st.maxDiff) + ' / ' + spec.requireUnequal.gap;
          cmp.className = 'aq-cmp' + (st.maxDiff >= spec.requireUnequal.gap ? ' ok' : '');
        } else { cmp.textContent = ''; cmp.className = 'aq-cmp'; }
      }
      draw2D();
      if (st.three) st.three.update(st.v);
    };
    const renderBoard = () => {
      const host = $('.pipeboard') || $('.challenge-grid');
      if (!host) return;
      if (spec.scene === 'colorpipe') {
        const wrapHost = host.parentNode;
        const tmp = document.createElement('div'); tmp.innerHTML = colorMarkup(st.board);
        const ng = tmp.querySelector('.challenge-grid');
        host.replaceWith(ng);
        bindColorCells();
        return;
      }
      const tmp = document.createElement('div'); tmp.innerHTML = boardMarkup(spec, st.board);
      const nb = tmp.querySelector('.pipeboard');
      host.replaceWith(nb);
      nb.querySelectorAll('[data-pb]').forEach(b => b.onclick = () => { AQ_BOARD.tap(st.board, +b.dataset.pb); refresh(); });
    };
    const bindColorCells = () => {
      root.querySelectorAll('[data-color-cell]').forEach(b => b.onclick = () => {
        st.board.paint = st.board.paint || 'blue';
        AQ_BOARD.tap(st.board, +b.dataset.colorCell);
        const res = AQ_BOARD.result(st.board);
        const n = $('#aq-notice'); if (n) n.textContent = '青 ' + (res.blue ? '接続' : '未接続') + '／赤 ' + (res.red ? '接続' : '未接続');
        refresh();
      });
    };

    root.querySelectorAll('[data-predict]').forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.predict, correct = i === q.correctIndex;
        root.querySelectorAll('[data-predict]').forEach(b => b.classList.remove('ok', 'ng'));
        btn.classList.add(correct ? 'ok' : 'ng');
        const msg = root.querySelector('.aq-predict-msg');
        msg.className = 'aq-predict-msg ' + (correct ? 'ok' : 'ng');
        msg.textContent = correct ? '正解。' + q.explanation : 'ちがいます。' + (spec.hints[0] || '装置を動かして観察してみよう。');
        if (window.AQ_SFX) AQ_SFX.play(correct ? 'success' : 'fail');
      };
    });
    root.querySelectorAll('[data-ctl]').forEach(inp => {
      inp.oninput = () => {
        const k = inp.dataset.ctl; st.v[k] = Number(inp.value);
        const out = root.querySelector('[data-out="' + k + '"]'); if (out) out.textContent = inp.value;
        record(k); refresh();
      };
    });
    root.querySelectorAll('[data-sel]').forEach(btn => {
      btn.onclick = () => {
        const k = btn.dataset.sel; st.v[k] = +btn.dataset.idx;
        root.querySelectorAll('[data-sel="' + k + '"]').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', b === btn); });
        record(k); refresh();
      };
    });
    root.querySelectorAll('[data-pb]').forEach(b => b.onclick = () => { AQ_BOARD.tap(st.board, +b.dataset.pb); refresh(); });
    if (spec.scene === 'colorpipe') bindColorCells();
    root.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => {
      st.board.paint = b.dataset.paint;
      root.querySelectorAll('[data-paint]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    });

    if (spec.view === '3D' && !isBoard) {
      const canvas = $('.aq-canvas');
      if (canvas) {
        if (!window.AQUA_3D) {
          const fb = document.createElement('div'); fb.className = 'aq-3d-fallback'; fb.textContent = '3D表示を読み込めませんでした。';
          canvas.replaceWith(fb);
        } else {
          if (window.__AQ_3D_INST) { try { window.__AQ_3D_INST.dispose(); } catch (e) { } window.__AQ_3D_INST = null; }
          st.three = window.AQUA_3D.mount(canvas, spec.scene, { stage: spec.stage || {}, spec });
          window.__AQ_3D_INST = st.three;
          if (st.three) st.three.update(st.v);
        }
      }
    }
    draw2D();

    $('#aq-check').onclic = null;
    $('#aq-check').onclick = () => {
      st.tries++;
      live = spec.read(st.v);
      if (isBoard) Object.assign(live, AQ_BOARD.result(st.board));
      else { live.ok = !!spec.ok(st.v, live); }
      r = live;
      const g = gate();
      if (r.ok && g.pass) return success();
      let reason;
      if (!g.touched) {
        reason = 'まだ装置を動かしていません。条件を変えて、測定値がどう変わるか観察してから確かめましょう。';
      } else if (!g.compareOk) {
        const label = (spec.controls.find(c => c.k === spec.compare.k) || {}).label || '条件';
        reason = '条件は近づいています。でも、まだ「' + label + '」を1つしか見ていません。値を変えて比べると、なぜそうなるかが見えます（比較 ' + g.count + '/' + g.need + '）。';
      } else if (!g.unequalOk) {
        reason = '左右の違いをまだ観察していません。片方を大きく変えて、流量や回転の違いを見てから確かめましょう。';
      } else {
        reason = spec.fail(st.v, r);
      }
      fail(reason);
    };
    $('#aq-hint').onclick = () => {
      st.hint = Math.min(3, st.hint + 1);
      const label = ['観察', '原理', '攻略の手がかり'][st.hint - 1];
      $('#aq-hint').textContent = 'ヒント：' + label + ' ' + st.hint + '/3';
      const box = $('#aq-notice'); box.className = 'message warning';
      box.innerHTML = '<b>ヒント（' + label + '）</b><br>' + esc(spec.hints[st.hint - 1] || spec.hints[2]);
      if (window.AQ_SFX) AQ_SFX.play('hint');
    };
    $('#aq-answer').onclick = () => {
      const box = $('#aq-notice'); box.className = 'message';
      box.innerHTML = '<b>正解：' + esc(q.answer) + '</b><br>' + esc(q.explanation) + '<br><span class="muted">装置の数値を変えて、自分の目でも確かめてみましょう。</span>';
      if (spec.win) showCard('科学の窓', spec.win(st.v, r), false);
    };
    $('#aq-retry').onclick = () => {
      st.v = initialValues(spec); st.obs = {}; spec.controls.forEach(c => { st.obs[c.k] = new Set([String(st.v[c.k])]); }); st.touched = false; st.maxDiff = 0; st.hint = 0;
      if (isBoard) st.board = AQ_BOARD.create(spec);
      root.querySelectorAll('[data-ctl]').forEach(inp => { inp.value = st.v[inp.dataset.ctl]; const o = root.querySelector('[data-out="' + inp.dataset.ctl + '"]'); if (o) o.textContent = inp.value; });
      root.querySelectorAll('[data-sel]').forEach(b => { const on = st.v[b.dataset.sel] === +b.dataset.idx; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $('#aq-hint').textContent = 'ヒント：観察 0/3';
      $('#aq-result').hidden = true;
      const n = $('#aq-notice'); n.className = 'message'; n.textContent = '装置を操作して、測定値を観察しよう。';
      refresh();
    };

    function showCard(titleText, body, isWin) {
      const res = $('#aq-result'); res.hidden = false;
      res.innerHTML = '<div class="aq-result-card' + (isWin ? ' ok' : '') + '"><h3>' + esc(titleText) + '</h3><p class="aq-win">' + esc(body) + '</p>' +
        '<p class="aq-terms">' + spec.terms.map(termButton).join(' ') + '</p></div>';
    }
    function success() {
      if (window.AQ_SFX) AQ_SFX.play('success');
      if (st.three) st.three.celebrate();
      const box = $('#aq-notice'); box.className = 'message good';
      box.innerHTML = '<b>成功！</b> 装置の条件がそろいました。下の「成功の記録」で理由を確かめよう。';
      showCard('🩵 成功の記録', spec.win(st.v, r), true);
      const stage = root.querySelector('.aq-stage');
      if (stage && stage.scrollIntoView) stage.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (window.AQ_HAPTICS) AQ_HAPTICS.tap('success');
      onSuccess(q);
    }
    function fail(reason) {
      if (window.AQ_SFX) AQ_SFX.play('fail');
      if (window.AQ_HAPTICS) AQ_HAPTICS.tap('medium');
      const box = $('#aq-notice'); box.className = 'message warning';
      box.innerHTML = '<b>まだ条件がそろいません。</b><br>' + esc(reason);
      const stageEl = root.querySelector('.aq-stage');
      if (stageEl) { stageEl.classList.remove('shake'); void stageEl.offsetWidth; stageEl.classList.add('shake'); }
    }
    if (state.cleared[q.id]) showCard('クリア済み', spec.win(st.v, r), true);
  };

  function boardHudText(spec, res) {
    const rows = [];
    if (spec.board.mode === 'connect') rows.push(['つないだ管', (res.pathNames || 0) + ' 本'], ['水源→ゴール', res.connected ? 'つながった' : 'まだ切れている']);
    else if (spec.board.mode === 'rotate') rows.push(['曲がり管の向き', ((res.dir || 0) * 90) + '°'], ['接続', res.rotated ? 'つながった' : 'ずれている']);
    else if (spec.board.mode === 'place') rows.push(['届いた畑', (res.reached || 0) + ' / 2']);
    else if (spec.board.mode === 'valve') rows.push(['逆止弁の向き', res.dir === 1 ? '左→右（通す）' : '右→左（止める）']);
    else if (spec.board.mode === 'network') rows.push(['届いた家', (res.reached || 0) + ' / 3'], ['枝管', (res.branches || 0) + ' 本（上限2）'], ['逆止弁', res.valveOk ? '供給向き' : '向きが違う']);
    else if (spec.board.mode === 'color') rows.push(['青の経路', res.blue ? '接続' : '未接続'], ['赤の経路', res.red ? '接続' : '未接続']);
    return '<div class="aq-boardhud">' + rows.map(r2 => '<div class="aq-row"><span>' + esc(r2[0]) + '</span><b>' + esc(r2[1]) + '</b></div>').join('') + '</div>';
  }
  function termButton(id) {
    const t = typeof GLOSSARY_BY_ID !== 'undefined' ? GLOSSARY_BY_ID[id] : null;
    if (!t) return '';
    return '<button type="button" class="term-link" data-term="' + id + '">' + esc(t.ja) + ' ⓘ</button>';
  }

  window.AQ_LAB = LAB;
})();
