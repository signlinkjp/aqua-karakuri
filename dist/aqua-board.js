/* AQUA KARAKURI No.004 — 配管盤の純粋ロジック（描画なし）
 * 画面（aqua-lab.js）と検証（aqua-verify.js / node tests）が同じ規則を使う。
 */
(function (root) {
  function create(spec) {
    const b = spec.board, n = b.rows * b.cols;
    return {
      spec, cells: new Array(n).fill(null), placed: new Array(n).fill(null),
      dir: b.mode === 'rotate' ? 1 : 0, valveDir: 0,
      paint: 'blue', paths: { blue: new Set([0, 12]), red: new Set([3, 15]) }
    };
  }
  function isFixed(spec, i) {
    const b = spec.board;
    return i === b.start || i === b.goal || (b.goals && b.goals.indexOf(i) >= 0);
  }
  function tap(st, i) {
    const b = st.spec.board;
    if (i < 0 || i >= st.cells.length || isFixed(st.spec, i)) return st;
    if (b.mode === 'connect') st.cells[i] = st.cells[i] ? null : 'pipe';
    else if (b.mode === 'network') { if (i === b.valve) st.valveDir = 1 - st.valveDir; else st.cells[i] = st.cells[i] ? null : 'pipe'; }
    else if (b.mode === 'rotate') { if (i === b.elbow) st.dir = (st.dir + 1) % 4; }
    else if (b.mode === 'place') st.placed[i] = st.placed[i] ? null : b.piece;
    else if (b.mode === 'valve') { if (i === b.cell) st.valveDir = 1 - st.valveDir; }
    else if (b.mode === 'color') {
      if (st.paths.blue.has(i)) st.paths.blue.delete(i);
      else if (st.paths.red.has(i)) st.paths.red.delete(i);
      else st.paths[st.paint].add(i);
    }
    return st;
  }
  function connected(st, from, to, passable) {
    const b = st.spec.board, cols = b.cols, seen = new Set([from]), q = [from];
    const canPass = passable instanceof Set ? (v => passable.has(v) || isFixed(st.spec, v)) : (v => !!passable[v] || isFixed(st.spec, v));
    while (q.length) {
      const n = q.shift();
      if (n === to) return true;
      const nb = [n - cols, n + cols, n % cols ? n - 1 : -1, n % cols < cols - 1 ? n + 1 : -1];
      for (const v of nb) {
        if (v < 0 || v >= b.rows * b.cols || seen.has(v)) continue;
        if (canPass(v)) { seen.add(v); q.push(v); }
      }
    }
    return false;
  }
  function passableSet(st, cells) {
    const b = st.spec.board, pass = new Set();
    cells.forEach((c, i) => { if (c) pass.add(i); });
    if (b.start !== undefined) pass.add(b.start);
    if (b.goal !== undefined) pass.add(b.goal);
    if (b.goals) b.goals.forEach(g => pass.add(g));
    if (b.valve !== undefined) pass.add(b.valve);
    if (b.cell !== undefined) pass.add(b.cell);
    return pass;
  }
  function result(st) {
    const b = st.spec.board, mode = b.mode;
    if (mode === 'connect') {
      const cells = st.cells.map((c, i) => c || ((b.pre || []).indexOf(i) >= 0 ? 'pipe' : null));
      const pass = passableSet(st, cells);
      const ok = connected(st, b.start, b.goal, pass);
      return { ok, connected: ok, pathNames: st.cells.filter(Boolean).length };
    }
    if (mode === 'network') {
      const cells = st.cells.map((c, i) => c || ((b.pre || []).indexOf(i) >= 0 ? 'pipe' : null));
      const pass = passableSet(st, cells);
      const reached = b.goals.filter(g => connected(st, b.start, g, pass)).length;
      const pipes = st.cells.filter(Boolean).length;
      const branches = pipes ? 1 : 0;
      return { ok: reached === b.goals.length && branches <= 2 && st.valveDir === 1, reached, branches, valveOk: st.valveDir === 1, pipes };
    }
    if (mode === 'rotate') return { ok: st.dir === 0, rotated: st.dir === 0, dir: st.dir };
    if (mode === 'place') {
      const cells = st.placed.map((c, i) => c || ((b.pre || []).indexOf(i) >= 0 ? 'pipe' : null));
      const pass = passableSet(st, cells);
      const r1 = connected(st, b.start, b.goals[0], pass), r2 = connected(st, b.start, b.goals[1], pass);
      return { ok: r1 && r2, reached: (r1 ? 1 : 0) + (r2 ? 1 : 0) };
    }
    if (mode === 'valve') return { ok: st.valveDir === 1, dir: st.valveDir };
    if (mode === 'color') {
      const blue = connected(st, 0, 12, st.paths.blue), red = connected(st, 3, 15, st.paths.red);
      return { ok: blue && red, blue, red };
    }
    return { ok: false };
  }
  function applySolution(spec) {
    const st = create(spec);
    (spec.board.solution || []).forEach(entry => {
      if (entry && typeof entry === 'object') { if (entry.paint) st.paint = entry.paint; tap(st, entry.i); }
      else tap(st, entry);
    });
    return { state: st, result: result(st) };
  }
  root.AQ_BOARD = { create, tap, result, connected, applySolution };
  if (typeof module !== 'undefined' && module.exports) module.exports = { create, tap, result, applySolution };
})(typeof window !== 'undefined' ? window : globalThis);
