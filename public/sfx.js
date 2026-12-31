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
    const sr = c.sampleRate, rnd = (a, b) => a + Math.random() * (b - a);
    if (!noiseBuf || noiseBuf.sampleRate !== sr) {
      noiseBuf = c.createBuffer(1, sr * 2, sr);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // phòng vang sáng (2 kênh lệch nhau nên nghe rộng): tiếng nào cũng có đuôi ngân thay vì tắt cụt như tiếng bíp
    const L = Math.round(sr * 2.2), ir = c.createBuffer(2, L, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < L; i++) { const x = i / L; lp += (Math.random() * 2 - 1 - lp) * (0.9 - 0.6 * x); d[i] = lp * Math.pow(1 - x, 3.2) * Math.min(1, i / 200); }
    }
    const room = c.createConvolver(), wetHP = c.createBiquadFilter();
    room.buffer = ir; wetHP.type = 'highpass'; wetHP.frequency.value = 500;
    room.connect(wetHP).connect(out);

    // nối ra loa: pan trái/phải + phần gửi vào phòng vang
    function send(node, wet = 0, pan = 0) {
      let n = node;
      if (pan && c.createStereoPanner) { n = c.createStereoPanner(); n.pan.value = pan; node.connect(n); }
      n.connect(out);
      if (wet) { const g = c.createGain(); g.gain.value = wet; n.connect(g).connect(room); }
    }
    const env = (t, a, d, v) => {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      return g;
    };
    // một nốt: f = tần số, to = trượt tới tần số khác, d = độ dài, v = âm lượng
    function tone(t, f, d, v, { type = 'sine', to = 0, a = 0.003, wet = 0, pan = 0, detune = 0 } = {}) {
      const o = c.createOscillator(), g = env(t, a, d, v);
      o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
      o.connect(g); send(g, wet, pan); o.start(t); o.stop(t + a + d + 0.03);
    }
    // chuông thuỷ tinh (FM): va chạm trong veo rồi ngân
    function glass(t, f, d, v, { wet = 0.4, pan = 0, ratio = 3.53, bite = 2.2 } = {}) {
      const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = env(t, 0.002, d, v);
      o.frequency.value = f; m.frequency.value = f * ratio;
      mg.gain.setValueAtTime(f * bite, t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + d * 0.35);
      m.connect(mg).connect(o.frequency); o.connect(g); send(g, wet, pan);
      for (const x of [o, m]) { x.start(t); x.stop(t + d + 0.05); }
    }
    // tiếng gió / tiếng xì: nhiễu trắng qua bộ lọc trượt f0 -> f1; rise = đoạn to dần
    function air(t, d, v, f0, f1, { q = 0.8, rise = 0.01, type = 'bandpass', wet = 0, pan = 0 } = {}) {
      const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f).connect(g); send(g, wet, pan); n.start(t, rnd(0, 1.5)); n.stop(t + d + 0.03);
    }
    // giọng Mochi: tiếng ngân tròn như "miu", có rung nhẹ, luyến từ f sang to
    function voice(t, f, to, d, v) {
      const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), form = c.createBiquadFilter(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d * 0.6);
      vib.frequency.value = 9; vg.gain.value = f * 0.012; vib.connect(vg).connect(o.frequency);
      form.type = 'lowpass'; form.Q.value = 4; form.frequency.setValueAtTime(f * 1.4, t); form.frequency.exponentialRampToValueAtTime(to * 3, t + d * 0.45); form.frequency.exponentialRampToValueAtTime(to * 1.2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.025); g.gain.setValueAtTime(v, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(form).connect(g); send(g, 0.22);
      for (const x of [o, vib]) { x.start(t); x.stop(t + d + 0.03); }
    }
    // tiếng bấm gốc: bong bóng "póc" tròn, vút nhẹ lên. Các tiếng bấm khác đều ghép từ tiếng này
    function hit(t, f, v = 1, pan = 0) {
      tone(t, f * 0.45, 0.075, 0.5 * v, { to: f * 1.15, a: 0.002, wet: 0.12, pan });
      tone(t + 0.012, f, 0.09, 0.1 * v, { wet: 0.3, pan });
      air(t, 0.012, 0.05 * v, 2500, 3500, { rise: 0.001 });
    }
    return { tone, air, glass, voice, hit, send, env, rnd, room, out, c };
  }

  // nốt ngũ cung Đô trưởng: tiếng nào vang cạnh nhau cũng thuận tai
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, D6 = 1174.66, E6 = 1318.5, G6 = 1568, C7 = 2093;
  const PENTA = [E5, G5, A5, C6];

  const SOUNDS = {
    tap: (k, t) => k.hit(t, PENTA[Math.floor(Math.random() * 4)]),
    tab: (k, t) => k.hit(t, G5, 0.85),
    pick: (k, t) => { k.hit(t, E5, 0.8, -0.2); k.hit(t + 0.075, C6, 0.9, 0.2); },
    page: (k, t) => { k.air(t, 0.2, 0.09, 1200, 5000, { rise: 0.07, wet: 0.3 }); k.hit(t + 0.05, A5, 0.6); },
    back: (k, t) => { k.hit(t, C6, 0.75, 0.2); k.hit(t + 0.08, G5, 0.8, -0.2); },
    confirm: (k, t) => { [C5, G5, C6, E6].forEach((f, i) => k.hit(t + i * 0.065, f, 0.75 + i * 0.06, (i - 1.5) * 0.25)); },
    dice: (k, t) => { let d = 0; for (let i = 0; i < 6; i++) { k.hit(t + d, PENTA[(i * 3) % 4] * (i % 2 ? 1 : 0.75), 0.5, i % 2 ? 0.4 : -0.4); d += 0.045 + i * 0.012; } k.hit(t + d + 0.03, E6, 1); },
    locked: (k, t) => { for (const d of [0, 0.11]) { k.tone(t + d, 210, 0.09, 0.34, { to: 130, a: 0.002 }); k.air(t + d, 0.03, 0.14, 900, 500, { q: 1.5 }); } },
    up: (k, t) => k.hit(t, C6, 0.75),
    down: (k, t) => k.hit(t, G5, 0.75),
    glass: (k, t) => { [G5, C6, E6, G6].forEach((f, i) => k.glass(t + i * 0.05, f * 2, 0.7, 0.07, { wet: 0.7, pan: (i - 1.5) * 0.35 })); },
    grab: (k, t) => k.air(t, 0.24, 0.12, 700, 2600, { rise: 0.1, wet: 0.25 }),
    // giọng Mochi theo từng biểu cảm
    'm:happy': (k, t) => { k.voice(t, 620, 930, 0.16, 0.3); k.voice(t + 0.15, 780, 1240, 0.22, 0.3); },
    'm:star': (k, t) => { k.voice(t, 700, 1180, 0.26, 0.24); [C6, E6, G6, C7].forEach((f, i) => k.glass(t + 0.1 + i * 0.06, f * 2, 0.6, 0.05, { wet: 0.7, pan: (i - 1.5) * 0.4 })); },
    'm:love': (k, t) => { k.voice(t, 560, 760, 0.42, 0.3); k.glass(t + 0.26, E6 * 2, 0.7, 0.05, { wet: 0.7 }); k.glass(t + 0.36, G6 * 2, 0.8, 0.04, { wet: 0.7 }); },
    'm:surprised': (k, t) => k.voice(t, 520, 1420, 0.2, 0.34),
    'm:shy': (k, t) => { k.voice(t, 880, 690, 0.2, 0.22); k.voice(t + 0.2, 760, 600, 0.28, 0.2); },
    'm:laugh': (k, t) => { [0, 0.12, 0.24, 0.36].forEach((d, i) => k.voice(t + d, 980 - i * 40, 720 - i * 30, 0.11, 0.3)); },
    'm:dizzy': (k, t) => { for (let i = 0; i < 4; i++) k.voice(t + i * 0.17, i % 2 ? 540 : 800 - i * 50, i % 2 ? 760 - i * 50 : 500, 0.2, 0.24); },
    // mở vé: 0 → 0,85 giây ánh sáng dồn lên, đúng 0,85 giây loé chói (khớp với show-fx.js), rồi ngân lấp lánh.
    // Độ "chói" nằm ở dải 3–12 kHz: tiếng "shing" kim loại + tiếng xì cao, gần như không có tiếng trầm.
    prism: (k, t) => {
      const F = 0.85, c = k.c;
      // dồn sáng: hợp âm răng cưa mở dần bộ lọc + tiếng chũm choẹ đảo ngược
      const lp = c.createBiquadFilter(), hp = c.createBiquadFilter(), g = c.createGain();
      lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(15000, t + F); lp.frequency.exponentialRampToValueAtTime(5000, t + F + 1.5);
      hp.type = 'highpass'; hp.frequency.value = 600;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.2); g.gain.exponentialRampToValueAtTime(0.06, t + F); g.gain.exponentialRampToValueAtTime(0.0001, t + F + 1.7);
      lp.connect(hp).connect(g); k.send(g, 0.5);
      for (const f of [C5, G5, C6, D6, E6, G6]) for (const dt of [-11, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + F + 1.75); }
      k.air(t, F + 0.03, 0.2, 2500, 11000, { type: 'highpass', rise: F, wet: 0.2 });
      k.tone(t, 1046, F, 0.05, { to: 6272, a: 0.05, wet: 0.5 });
      for (let i = 0; i < 12; i++) k.glass(t + F * (1 - Math.pow(1 - i / 12, 1.7)), [C6, E6, G6, C7][i % 4] * (i > 5 ? 2 : 1), 0.3, 0.02 + i * 0.002, { wet: 0.6, pan: k.rnd(-0.7, 0.7) });
      // loé: "shing"! các hoạ âm kim loại rất cao, mỗi âm hai dao động lệch nhau vài Hz nên rung lấp lánh
      [2093, 3136, 4186, 5274, 6272, 7902, 9397, 11175].forEach((f, i) => { for (const s of [-1, 1]) k.tone(t + F, f + s * (2 + i), 2.1 - i * 0.14, 0.05 - i * 0.003, { wet: 0.6, pan: s * 0.6, a: 0.002 }); });
      k.glass(t + F, 4186, 1.6, 0.1, { wet: 0.7, ratio: 1.41, bite: 1.4 });
      k.air(t + F, 0.55, 0.3, 7000, 9500, { type: 'highpass', rise: 0.002, wet: 0.5 });
      k.tone(t + F, 170, 0.16, 0.16, { to: 80, a: 0.002 });
      // bụi sáng rơi lại
      for (let i = 0; i < 14; i++) k.glass(t + F + 0.12 + i * 0.075, [G6, C7, D6 * 2, E6 * 2, G6 * 2][Math.floor(k.rnd(0, 5))] * 2, 0.4, 0.028 * (1 - i / 17), { wet: 0.8, pan: k.rnd(-0.9, 0.9) });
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
    bus.gain.value = name === 'prism' ? v * 1.1 : v * 1.7;   // tiếng bấm ngắn nên cần to hơn để không chìm dưới nhạc
    SOUNDS[name](ctx.k, ctx.currentTime + 0.005);
  }
  window.SFX = { play, SOUNDS, kit };   // SOUNDS, kit: để thử tiếng khi chỉnh sửa

  // ---------- gắn tiếng cho cả trang ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RULES = [
    ['.welcome', 'confirm'],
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
