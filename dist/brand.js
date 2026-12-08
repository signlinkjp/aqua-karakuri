/* AQUA KARAKURI 🩵 — 正式オープニング（SVG + CSSアニメーション）
 * 水色のハート型の水滴が落ち、ハート型の波紋が広がり、青い水滴＋金色の歯車の
 * アイコン（同梱 icon.svg）と正式タイトルが現れる。
 */
(function () {
  function showOpening() {
    const old = document.getElementById('opening');
    if (old) old.remove();
    let saved = {};
    try { saved = (JSON.parse(localStorage.getItem('mizu-v03') || '{}').settings) || {}; } catch (e) { }
    const reduced = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || saved.motion;

    const overlay = document.createElement('div');
    overlay.id = 'opening';
    overlay.className = reduced ? 'op-reduced' : '';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'AQUA KARAKURI オープニング');
    overlay.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:99999;background:#021a2e;overflow:hidden;opacity:1;display:block;margin:0;padding:0;transform:translateZ(0);will-change:opacity;';

    overlay.innerHTML =
      '<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs>' +
      '<radialGradient id="hw" cx="34%" cy="22%"><stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="#a9f1ff"/><stop offset="1" stop-color="#1186c4"/></radialGradient>' +
      '<linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#021a2e"/><stop offset=".42" stop-color="#07456b"/><stop offset=".68" stop-color="#0a6f9f"/><stop offset="1" stop-color="#062f4a"/></linearGradient>' +
      '<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f7ff" stop-opacity=".22"/><stop offset="1" stop-color="#c8f7ff" stop-opacity="0"/></linearGradient>' +
      '<filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>' +
      '</defs>' +
      '<rect width="360" height="640" fill="url(#bgGrad)"/>' +
      [0, 1, 2, 3, 4].map(i => '<path d="M' + (30 + i * 74) + ' 0 l-22 0 l34 440 l30 0 Z" fill="url(#ray)"/>').join('') +
      '<g class="op-bubbles">' + Array.from({ length: 14 }, (_, i) => '<circle cx="' + (20 + (i * 53) % 330) + '" cy="' + (120 + (i * 97) % 330) + '" r="' + (1.2 + (i % 3)) + '" fill="none" stroke="#bff2ff" stroke-opacity=".45"/>').join('') + '</g>' +
      // 水面
      '<path d="M0 430 Q90 424 180 430 T360 430 V640 H0 Z" fill="#062c47" opacity=".72"/>' +
      '<path d="M0 430 Q90 424 180 430 T360 430" fill="none" stroke="#c8f7ff" stroke-opacity=".8" stroke-width="2"/>' +
      // 波紋（ハート）
      '<g class="op-ripples" transform="translate(180 436)">' +
      '<path class="op-ripple r1" d="M0 46C-64 4 -96 58 0 106C96 58 64 4 0 46Z"/>' +
      '<path class="op-ripple r2" d="M0 46C-64 4 -96 58 0 106C96 58 64 4 0 46Z"/>' +
      '<path class="op-ripple r3" d="M0 46C-64 4 -96 58 0 106C96 58 64 4 0 46Z"/>' +
      '</g>' +
      // 落下するハートの水滴
      '<g transform="translate(180 436)">' +
      '<g class="op-drop">' +
      '<path d="M0 -52C-40 -16 -58 6 0 44C58 6 40 -16 0 -52Z" fill="url(#hw)" stroke="#e6ffff" stroke-width="2.5"/>' +
      '<ellipse cx="-12" cy="-14" rx="6" ry="11" fill="#ffffff" opacity=".8" transform="rotate(-24 -12 -14)"/>' +
      '</g></g>' +
      '<g class="op-splash">' + Array.from({ length: 12 }, (_, i) => {
        const a = -Math.PI / 2 + (i - 5.5) * 0.22, r = 26 + (i % 4) * 9;
        return '<circle cx="' + (180 + Math.cos(a) * r) + '" cy="' + (432 + Math.sin(a) * r * 0.7) + '" r="' + (1.6 + (i % 2)) + '" fill="#d9fbff"/>';
      }).join('') + '</g>' +
      // アイコン
      '<g transform="translate(180 300)">' +
      '<g class="op-icon">' +
      '<circle r="86" fill="#5fd3f0" opacity=".14"/>' +
      '<circle r="70" fill="none" stroke="#bff2ff" stroke-opacity=".5" stroke-width="1.6"/>' +
      '<image href="icon.svg" x="-62" y="-62" width="124" height="124" preserveAspectRatio="xMidYMid slice"/>' +
      '</g></g>' +
      '</svg>' +
      '<div id="op-title"><div class="op-heart" aria-hidden="true"></div><b><span class="op-name">AQUA KARAKURI</span> <span class="op-hb">🩵</span></b><small>水で遊ぶ。水を学ぶ。水を操る。</small></div>' +
      '<button id="skip-opening" aria-label="オープニングをスキップ">スキップ</button>' +
      '<div id="op-credit">No.005 開発版・TestFlight Build 1 準備</div>';
    document.documentElement.appendChild(overlay);

    let closed = false;
    function close() {
      if (closed) return; closed = true;
      overlay.style.transition = 'opacity .45s ease';
      overlay.style.opacity = '0';
      setTimeout(() => { try { overlay.remove(); } catch (e) { } }, 470);
      try { window.dispatchEvent(new CustomEvent('aqua-opening-done')); } catch (e) { }
    }
    overlay.querySelector('#skip-opening').onclick = close;
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    if (window.AQ_SFX) { setTimeout(() => AQ_SFX.play('drop'), 900); setTimeout(() => AQ_SFX.play('open'), 1400); }
    if (window.AQ_HAPTICS) setTimeout(() => AQ_HAPTICS.tap('light'), 900);
    const DUR = reduced ? 1200 : 4600;
    setTimeout(close, DUR);
  }
  window.AQ_OPENING = showOpening;
  let s0 = {};
  try { s0 = JSON.parse(localStorage.getItem('mizu-v03') || '{}').settings || {}; } catch (e) { }
  if (s0.opening !== false) showOpening();
})();
