/* AQUA KARAKURI No.004 — 音と振動（外部素材なしのWebAudio合成）
 * BGMは静かな水のパッド。効果音は水滴・成功・失敗・ヒント。
 * iOSではネイティブの AquaHaptics プラグイン、Webでは navigator.vibrate。
 */
(function () {
  let ctx = null, master = null, bgmGain = null, bgmTimer = null, started = false;
  const settings = () => (window.state && state.settings) || { sound: true, bgm: true };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = 0; bgmGain.connect(master);
    return ctx;
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { }); }

  const SFX = {
    play(name) {
      if (!settings().sound) return;
      const c = ensure(); if (!c) return; resume();
      const t = c.currentTime;
      const tone = (freq, dur, type, vol, when) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0, t + (when || 0));
        g.gain.linearRampToValueAtTime(vol || 0.08, t + (when || 0) + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (when || 0) + dur);
        o.connect(g); g.connect(master); o.start(t + (when || 0)); o.stop(t + (when || 0) + dur + 0.02);
      };
      if (name === 'success') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.09, i * 0.09));
        if (window.AQ_HAPTICS) AQ_HAPTICS.tap('success');
      } else if (name === 'fail') {
        tone(220, 0.18, 'sine', 0.07); tone(164.8, 0.28, 'sine', 0.05, 0.08);
        if (window.AQ_HAPTICS) AQ_HAPTICS.tap('medium');
      } else if (name === 'hint') {
        tone(880, 0.12, 'sine', 0.05); tone(1174.7, 0.16, 'sine', 0.04, 0.06);
      } else if (name === 'drop') {
        tone(1200, 0.1, 'sine', 0.06); tone(600, 0.18, 'sine', 0.05, 0.05);
      } else if (name === 'click') {
        tone(660, 0.06, 'square', 0.02);
      } else if (name === 'open') {
        [392, 523.25, 659.25].forEach((f, i) => tone(f, 0.6, 'sine', 0.05, i * 0.12));
      }
    },
    bgmOn(on) {
      const c = ensure(); if (!c) return;
      resume();
      const target = on && settings().bgm ? 0.16 : 0;
      bgmGain.gain.linearRampToValueAtTime(target, c.currentTime + 1.2);
      if (on && !bgmTimer) schedule();
      if (!on && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    }
  };

  // 静かな4音ループ（Dmaj7系）。音量は控えめ、端末の負荷も小さい。
  const CHORDS = [[293.66, 369.99, 440.0, 523.25], [261.63, 329.63, 392.0, 493.88], [220.0, 277.18, 329.63, 440.0], [246.94, 311.13, 369.99, 493.88]];
  function schedule() {
    let i = 0;
    const playChord = () => {
      const c = ctx; if (!c || !settings().bgm) return;
      const t = c.currentTime;
      CHORDS[i % CHORDS.length].forEach((f, k) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = k === 3 ? 'sine' : 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035 / (k + 1), t + 1.4);
        g.gain.linearRampToValueAtTime(0.0001, t + 4.4);
        o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + 4.6);
      });
      // 水滴のきらめき
      if (i % 2 === 1) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = 1568;
        g.gain.setValueAtTime(0.0, t + 1.2); g.gain.linearRampToValueAtTime(0.02, t + 1.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
        o.connect(g); g.connect(bgmGain); o.start(t + 1.2); o.stop(t + 2.7);
      }
      i++;
    };
    playChord();
    bgmTimer = setInterval(playChord, 4400);
  }

  const HAPTICS = {
    tap(kind) {
      if (!settings().haptics) return;
      try {
        const cap = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.AquaHaptics;
        if (cap && cap.impact) { cap.impact({ style: kind || 'light' }); return; }
      } catch (e) { }
      if (navigator.vibrate) { try { navigator.vibrate(kind === 'success' ? [18, 40, 24] : kind === 'medium' ? 22 : 12); } catch (e) { } }
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => { });
    else { ctx.resume().catch(() => { }); if (settings().bgm) SFX.bgmOn(true); }
  });
  // 最初のタップで音を解錠（iOSの自動再生制限）
  const unlock = () => { const c = ensure(); if (c) { resume(); if (settings().bgm) SFX.bgmOn(true); } window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock, { once: true });

  window.AQ_SFX = SFX; window.AQ_HAPTICS = HAPTICS;
  window.AQ_AUDIO = { resume: () => { const c = ensure(); if (c) resume(); } };
})();
