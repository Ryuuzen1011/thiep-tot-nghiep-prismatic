// Hiệu ứng nền vẽ bằng canvas: pháo hoa nổ trên trời (bắn theo nhịp bass khi có nhạc) và nốt nhạc bay lên từ khán giả.
// Đọc nhịp từ window.StageBeat do spectrum.js cập nhật. Tắt khi người dùng bật "giảm chuyển động".
(function () {
  const cv = document.querySelector('.stage-bg .fx');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cv.getContext('2d');
  const COLORS = ['#ff8ad8', '#c9b6ff', '#7fe9ff', '#b8ffdf', '#ffd36b', '#ffffff'];
  const NOTES = ['♪', '♫', '♬', '♩'];
  let W = 0, H = 0, small = false;

  function resize() {
    const dpr = (window.Perf && Perf.dpr) || Math.min(window.devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight; small = W < 600;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const rockets = [], sparks = [], notes = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function launch() {
    if (rockets.length >= 2) return;
    const x = W * rnd(0.12, 0.88);
    rockets.push({ x, y: H * 0.78, vx: rnd(-0.4, 0.4), vy: -rnd(7, 9.5) * (H / 800), top: H * rnd(0.12, 0.38), color: pick(COLORS) });
  }

  function explode(r) {
    const n = window.Perf && Perf.low ? 22 : small ? 30 : 56;
    const c2 = pick(COLORS);
    const speed = rnd(2.2, 3.4) * Math.max(0.7, Math.min(1.2, W / 900));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.05, 0.05);
      const v = speed * rnd(0.6, 1);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: rnd(0.011, 0.018), color: i % 3 ? r.color : c2, size: rnd(1.4, 2.4) });
    }
  }

  function addNote() {
    if (notes.length > (small ? 6 : 12)) return;
    notes.push({ x: W * rnd(0.05, 0.95), y: H - rnd(60, 110), vy: -rnd(0.5, 0.9), sway: rnd(0, Math.PI * 2), life: 1,
      char: pick(NOTES), color: pick(COLORS), size: rnd(14, 24) });
  }

  let last = 0, nextFw = 1500, nextNote = 600, lastBeatFw = 0, prevBeat = 0;
  function frame(t) {
    const lite = window.Perf && Perf.lite;
    if (lite && last && t - last < 31) { raf = requestAnimationFrame(frame); return; } // 30 khung hình/giây
    const dt = Math.min(64, t - (last || t)); last = t;
    const k = dt / 16.7;
    const sb = window.StageBeat || { beat: 0, live: false };

    // pháo hoa: theo nhịp khi có nhạc, thưa hơn khi chưa có
    nextFw -= dt; nextNote -= dt;
    // pháo hoa theo xung trống (kick): mỗi nhịp mạnh bắn một quả, tối đa ~1 quả / 0,7s
    const hit = sb.live && (sb.kick || 0) > 0.95 && prevBeat <= 0.95 && t - lastBeatFw > 700;
    prevBeat = sb.kick || 0;
    if (hit) { launch(); lastBeatFw = t; }
    if (nextFw <= 0) { launch(); nextFw = sb.live ? rnd(2500, 4500) : rnd(3800, 6500); }
    if (nextNote <= 0) { addNote(); nextNote = sb.live ? rnd(250, 600) / (0.6 + (sb.mid || 0)) : rnd(1400, 2400); } // nốt nhạc dày hơn khi có giọng/nhạc cụ

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * k; r.y += r.vy * k; r.vy += 0.06 * k;
      ctx.fillStyle = r.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.fillRect(r.x - 1, r.y, 2, 18);
      if (r.y <= r.top || r.vy >= 0) { explode(r); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * k; s.y += s.vy * k; s.vy += 0.035 * k; s.vx *= 0.985; s.vy *= 0.985;
      s.life -= s.decay * k;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, s.life * 1.4) * (0.6 + Math.random() * 0.4); // lấp lánh
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      n.y += n.vy * k; n.sway += 0.03 * k; n.life -= 0.0035 * k;
      if (n.life <= 0) { notes.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, n.life * 2) * 0.75;
      ctx.fillStyle = n.color;
      ctx.font = `900 ${n.size}px sans-serif`;
      ctx.fillText(n.char, n.x + Math.sin(n.sway) * 14, n.y);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  let raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  });
})();
