// Hiệu ứng con trỏ: vòng sáng hologram đi theo chuột (to ra khi trỏ vào nút / nhân vật),
// vệt sao lấp lánh khi di chuột, và gợn sóng + tia sáng khi bấm. Trên điện thoại chỉ có gợn sóng ở chỗ chạm.
// Con trỏ gốc vẫn giữ nguyên để không ảnh hưởng thao tác. Tắt khi người dùng bật "giảm chuyển động".
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = matchMedia('(pointer: fine)').matches;
  const COLORS = ['#ff8ad8', '#c9b6ff', '#7fe9ff', '#b8ffdf', '#ffd36b'];
  const INTERACTIVE = 'a, button, [role="button"], [data-mascot], .opt, label, input[type="range"], .tap';
  const TEXT = 'input:not([type="range"]), textarea';

  const cv = document.createElement('canvas');
  cv.className = 'cursor-fx';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0;
  function resize() {
    const dpr = window.Perf && Perf.lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  let ring = null;
  if (fine) {
    ring = document.createElement('div');
    ring.className = 'cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring);
  }

  const parts = [], ripples = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let mx = -100, my = -100, rx = -100, ry = -100, lastX = 0, lastY = 0, running = false;

  function sparkle(x, y, burst) {
    const a = burst ? rnd(0, Math.PI * 2) : rnd(-Math.PI, 0);
    const v = burst ? rnd(1.5, 3.5) : rnd(0.2, 0.8);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (burst ? 0 : 0.3), life: 1,
      decay: burst ? rnd(0.025, 0.04) : rnd(0.022, 0.04), size: burst ? rnd(3, 5.5) : rnd(2.8, 4.8), color: pick(COLORS), rot: rnd(0, 3) });
  }

  function star(x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill(); ctx.restore();
  }

  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.vx *= 0.96; p.life -= p.decay; p.rot += 0.05;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      star(p.x, p.y, p.size * (0.5 + p.life * 0.5), p.rot);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.t += 0.045;
      if (r.t >= 1) { ripples.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - r.t, 3);
      ctx.globalAlpha = (1 - r.t) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5 * (1 - r.t) + 0.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, 6 + e * r.max, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (ring) {
      rx += (mx - rx) * 0.22; ry += (my - ry) * 0.22;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    }
    const ringMoving = ring && (Math.abs(mx - rx) > 0.3 || Math.abs(my - ry) > 0.3);
    if (parts.length || ripples.length || ringMoving) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    if (ring && !ring.classList.contains('on')) { rx = mx; ry = my; ring.classList.add('on'); }
    const dist = Math.hypot(mx - lastX, my - lastY);
    if (dist > 14 && parts.length < 90) {
      sparkle(mx, my, false);
      if (dist > 40) sparkle((mx + lastX) / 2, (my + lastY) / 2, false);
      lastX = mx; lastY = my;
    }
    start();
  }, { passive: true });

  addEventListener('pointerdown', (e) => {
    const x = e.clientX, y = e.clientY;
    ripples.push({ x, y, t: 0, max: e.pointerType === 'mouse' ? 34 : 42, color: pick(COLORS) });
    for (let i = 0; i < (e.pointerType === 'mouse' ? 10 : 6); i++) sparkle(x, y, true);
    if (ring) ring.classList.add('down');
    start();
  }, { passive: true });
  addEventListener('pointerup', () => ring && ring.classList.remove('down'), { passive: true });

  if (ring) {
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target;
      ring.classList.toggle('text', !!t.closest(TEXT));
      ring.classList.toggle('hover', !!t.closest(INTERACTIVE));
      ring.classList.toggle('mascot', !!t.closest('[data-mascot]'));
    });
    document.documentElement.addEventListener('mouseleave', () => ring.classList.remove('on'));
    document.addEventListener('visibilitychange', () => document.hidden && ring.classList.remove('on'));
  }
})();
