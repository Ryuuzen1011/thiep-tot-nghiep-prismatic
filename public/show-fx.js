// Ba hiệu ứng "sân khấu" của thiệp:
//  - ShowFX.open(xong): bấm "Mở vé" -> pha lê xoay nhanh, toả tia cầu vồng, loé sáng rồi chuyển màn
//  - vé mời: nghiêng nhẹ theo chuột, vệt hologram chạy theo (điện thoại: vệt sáng lướt qua một lần, xem style.css)
//  - ShowFX.confetti(): pháo giấy khi khách vừa check-in xong
// Người dùng bật "giảm chuyển động" thì bỏ qua cả ba, thiệp vẫn chạy bình thường.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opening = false;

  function open(done) {
    if (opening) return;
    if (reduce) return done();
    opening = true;
    const box = document.querySelector('.prism-box');
    const r = box ? box.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 4, width: 0, height: 0 };
    const el = document.createElement('div');
    el.className = 'open-fx';
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--ox', `${r.left + r.width / 2}px`);
    // pha lê có thể đã cuộn khỏi màn hình trên điện thoại nhỏ: giữ tâm tia sáng trong khung nhìn
    el.style.setProperty('--oy', `${Math.max(0, Math.min(innerHeight, r.top + r.height / 2))}px`);
    el.innerHTML = '<i class="of-rays"></i><i class="of-flash"></i>';
    document.body.append(el);
    if (window.Prism) window.Prism.burst();
    if (window.SFX) window.SFX.play('prism');              // loé sáng ở 0,85 giây, khớp với setTimeout bên dưới
    setTimeout(() => { opening = false; done(); }, 850);   // đổi màn đúng lúc loé sáng nhất
    setTimeout(() => el.remove(), 1500);
  }

  // ---------- vé nghiêng theo chuột ----------
  const ticket = document.querySelector('.ticket');
  if (ticket && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let raf = 0, px = 0.5, py = 0.5;
    ticket.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const w = ticket.offsetWidth, h = ticket.offsetHeight, b = ticket.getBoundingClientRect();
      px = Math.max(0, Math.min(1, (e.clientX - (b.left + b.width / 2)) / w + 0.5));
      py = Math.max(0, Math.min(1, (e.clientY - (b.top + b.height / 2)) / h + 0.5));
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        ticket.classList.add('tilting');
        ticket.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
        ticket.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
        ticket.style.setProperty('--fx', `${(px * 200 - 100).toFixed(1)}%`);
      });
    });
    ticket.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf); raf = 0;
      ticket.classList.remove('tilting');
      ticket.style.setProperty('--rx', '0deg');
      ticket.style.setProperty('--ry', '0deg');
    });
  }

  // ---------- pháo giấy ----------
  const COLORS = ['#ff8ad8', '#c9b6ff', '#7fe9ff', '#b8ffdf', '#ffd36b', '#ffffff'];
  function confetti() {
    if (reduce) return;
    const cv = document.createElement('canvas');
    cv.className = 'confetti-fx';
    cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    const W = cv.width = innerWidth, H = cv.height = innerHeight;
    const ctx = cv.getContext('2d');
    const n = window.Perf && window.Perf.low ? 24 : window.Perf && window.Perf.lite ? 45 : 90;
    const bits = [];
    for (const side of [0, 1]) for (let i = 0; i < n; i++) {   // hai súng ở hai góc dưới, bắn chéo vào giữa
      const a = (side ? 180 + 68 : -68) + (Math.random() - 0.5) * 44, v = (0.75 + Math.random() * 0.75) * H * 1.25;
      bits.push({ x: side ? W + 8 : -8, y: H * 0.86, vx: Math.cos(a * Math.PI / 180) * v * 0.8, vy: Math.sin(a * Math.PI / 180) * v,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12,
        f: Math.random() * 6.28, c: COLORS[i % COLORS.length], round: i % 5 === 0 });
    }
    const T = 3600;
    let t0 = 0, last = 0;
    (function frame(t) {
      if (!t) return requestAnimationFrame(frame);
      if (!t0) t0 = last = t;
      const dt = Math.min(0.05, (t - last) / 1000), age = t - t0; last = t;
      if (age > T) return cv.remove();
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, (T - age) / 700);
      for (const b of bits) {
        const drag = Math.exp(-1.5 * dt);
        b.vx *= drag; b.vy = b.vy * drag + H * 0.75 * dt;
        b.x += (b.vx + Math.sin(b.f + age / 300) * 25) * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        const flip = Math.cos(b.f + age / 130);                // tờ giấy lật qua lật lại
        const s = Math.sin(b.r), c = Math.cos(b.r);
        ctx.setTransform(c, s, -s * flip, c * flip, b.x, b.y);
        ctx.fillStyle = b.c;
        if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.w / 2, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      requestAnimationFrame(frame);
    })();
  }

  window.ShowFX = { open, confetti };
})();
