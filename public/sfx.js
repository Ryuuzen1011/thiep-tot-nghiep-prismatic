// Âm thanh phản hồi khi bấm. Mọi tiếng đều do trình duyệt tự tổng hợp (Web Audio), không cần tải file.
// SFX.play(tên) phát một tiếng; cuối file là phần tự gắn tiếng cho nút, thẻ, tab… của cả trang.
// Âm lượng đi theo trình phát nhạc: tắt tiếng ở đó thì các tiếng này cũng tắt.
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  const BASE = 0.55;                 // âm lượng chung của tiếng phản hồi (0 → 1)
  let ctx = null, bus = null, noiseBuf = null;

  function level() {
    const m = window.BGMusic;
    if (!m || !('level' in m)) return BASE;
    return m.level > 0 ? BASE * (0.4 + 0.6 * Math.min(1, m.level * 1.6)) : 0;
  }

  // ---------- nhạc cụ nhỏ ----------
  function kit(c, out) {
    if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // vọng nhẹ cho tiếng lấp lánh
    const echo = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
    echo.delayTime.value = 0.13; fb.gain.value = 0.36; wet.gain.value = 0.3;
    echo.connect(fb).connect(echo); echo.connect(wet).connect(out);
    const send = (g, amt) => { g.connect(out); if (amt) { const s = c.createGain(); s.gain.value = amt; g.connect(s).connect(echo); } };
    // một nốt: f = tần số, to = trượt tới tần số khác, d = độ dài, v = âm lượng
    function tone(t, f, d, v, { type = 'sine', to = 0, a = 0.005, wetAmt = 0 } = {}) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      o.connect(g); send(g, wetAmt); o.start(t); o.stop(t + a + d + 0.03);
    }
    // tiếng gió: nhiễu trắng qua bộ lọc trượt f0 -> f1; rise = đoạn to dần
    function air(t, d, v, f0, f1, { q = 0.8, rise = 0.02, type = 'bandpass' } = {}) {
      const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + d + 0.03);
    }
    const bell = (t, f, d, v, w = 0.5) => { tone(t, f, d, v, { wetAmt: w }); tone(t, f * 2.01, d * 0.5, v * 0.35, { wetAmt: w }); };
    return { tone, air, bell, send };
  }

  // nốt ngũ cung Đô trưởng: tiếng nào vang cạnh nhau cũng thuận tai
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, D6 = 1174.66, E6 = 1318.5, G6 = 1568, A6 = 1760, C7 = 2093;

  const SOUNDS = {
    tap: (k, t) => { k.tone(t, 620, 0.07, 0.2, { type: 'triangle', to: 880 }); },
    tab: (k, t) => { k.tone(t, G5, 0.08, 0.18, { type: 'triangle' }); },
    pick: (k, t) => { k.bell(t, E5, 0.16, 0.17, 0.2); k.bell(t + 0.06, A5, 0.22, 0.17, 0.3); },
    page: (k, t) => { k.air(t, 0.16, 0.14, 900, 3200); k.tone(t, C6, 0.09, 0.09, { type: 'triangle' }); },
    back: (k, t) => { k.tone(t, A5, 0.08, 0.17, { type: 'triangle' }); k.tone(t + 0.07, E5, 0.11, 0.17, { type: 'triangle' }); },
    confirm: (k, t) => { [C5, E5, G5, C6].forEach((f, i) => k.bell(t + i * 0.055, f, 0.28, 0.15, 0.35)); },
    dice: (k, t) => { for (let i = 0; i < 6; i++) k.tone(t + i * 0.05, 420 + Math.random() * 700, 0.05, 0.13, { type: 'square', to: 300 }); k.bell(t + 0.34, C6, 0.3, 0.16); },
    locked: (k, t) => { k.tone(t, 196, 0.1, 0.24, { type: 'triangle' }); k.tone(t + 0.12, 165, 0.16, 0.24, { type: 'triangle' }); },
    up: (k, t) => k.tone(t, 660, 0.06, 0.18, { type: 'triangle', to: 990 }),
    down: (k, t) => k.tone(t, 760, 0.06, 0.18, { type: 'triangle', to: 500 }),
    glass: (k, t) => { [G6, C7, E6 * 2].forEach((f, i) => k.bell(t + i * 0.045, f, 0.35, 0.07, 0.6)); },
    grab: (k, t) => { k.air(t, 0.18, 0.1, 500, 1500); k.tone(t, 380, 0.1, 0.1, { to: 560 }); },
    // giọng Mochi theo từng biểu cảm
    'm:happy': (k, t) => { k.tone(t, 600, 0.09, 0.22, { to: 960 }); k.tone(t + 0.11, 760, 0.12, 0.22, { to: 1240 }); },
    'm:star': (k, t) => { [C6, E6, G6, C7].forEach((f, i) => k.bell(t + i * 0.06, f, 0.3, 0.11, 0.6)); },
    'm:love': (k, t) => { k.tone(t, 520, 0.2, 0.2, { to: 780, a: 0.03 }); k.bell(t + 0.18, E6, 0.35, 0.11, 0.6); k.bell(t + 0.28, A6, 0.4, 0.09, 0.6); },
    'm:surprised': (k, t) => { k.tone(t, 420, 0.13, 0.26, { to: 1300 }); },
    'm:shy': (k, t) => { k.tone(t, 820, 0.14, 0.17, { to: 600, a: 0.02 }); k.tone(t + 0.16, 700, 0.18, 0.15, { to: 520, a: 0.02 }); },
    'm:laugh': (k, t) => { [0, 0.1, 0.2, 0.3].forEach((d, i) => k.tone(t + d, 900 - i * 45, 0.07, 0.22, { type: 'triangle', to: 620 - i * 30 })); },
    'm:dizzy': (k, t) => { for (let i = 0; i < 5; i++) k.tone(t + i * 0.13, i % 2 ? 480 : 700 - i * 40, 0.13, 0.17, { to: i % 2 ? 660 - i * 40 : 440 }); },
    // mở vé: 0 → 0,85 giây ánh sáng dâng lên, đúng 0,85 giây loé sáng (khớp với show-fx.js), rồi ngân dần
    prism: (k, t) => {
      const F = 0.85;
      k.air(t, F + 0.05, 0.2, 300, 7000, { q: 1.1, rise: F });
      k.tone(t, 130.8, F, 0.1, { type: 'sawtooth', to: 523.25, a: F * 0.8 });
      [C5, D5, E5, G5, A5, C6, D6, E6, G6, A6].forEach((f, i) => k.bell(t + F * (1 - Math.pow(1 - i / 10, 1.6)), f, 0.22, 0.05 + i * 0.006, 0.5));
      k.tone(t + F, 150, 0.7, 0.42, { to: 42 });
      k.air(t + F, 1.1, 0.26, 7500, 500, { q: 0.5 });
      [C5, G5, C6, E6, G6].forEach((f) => k.bell(t + F, f, 1.3, 0.085, 0.5));
      [C7, G6 * 2, E6 * 2, C7 * 2].forEach((f, i) => k.bell(t + F + 0.12 + i * 0.1, f, 0.45, 0.035, 0.8));
    },
  };

  function ensure() {
    if (!AC) return false;
    if (!ctx) {
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return false; }
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = 0.002;
      bus = ctx.createGain(); bus.connect(limit).connect(ctx.destination);
      ctx.k = kit(ctx, bus);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }

  let lastName = '', lastAt = 0;
  function play(name) {
    const v = level(), now = performance.now();
    if (!SOUNDS[name] || !v || (name === lastName && now - lastAt < 40) || !ensure()) return;
    lastName = name; lastAt = now;
    bus.gain.value = name === 'prism' ? v : v * 1.7;   // tiếng bấm ngắn nên cần to hơn để không chìm dưới nhạc
    SOUNDS[name](ctx.k, ctx.currentTime + 0.005);
  }
  window.SFX = { play, SOUNDS, kit };   // SOUNDS, kit: để thử tiếng khi chỉnh sửa

  // ---------- gắn tiếng cho cả trang ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RULES = [
    ['#btn-start', reduce ? 'confirm' : null],            // show-fx.js phát tiếng pha lê chiếu sáng
    ['[data-mascot3d]', null],                            // mascot3d.js phát theo biểu cảm
    ['[data-mascot]', 'm:happy'],
    ['.prism-box', 'glass'],
    ['.mp-mute, .mp-range', null],
    ['.opt.locked', 'locked'], ['.opt', 'pick'], ['#tabs button', 'tab'], ['#btn-random', 'dice'],
    ['#g-minus', 'down'], ['#g-plus', 'up'], ['#f-attending button', 'pick'],
    ['.nav-back, #btn-back-lab, #btn-view-ticket', 'back'],
    ['.tap, #btn-skip', 'page'],
    ['.btn.primary', 'confirm'],
    ['button, a[href]', 'tap'],
  ];
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    for (const [sel, name] of RULES) if (e.target.closest(sel)) { if (name) window.SFX.play(name); return; }
  }, true);
})();
