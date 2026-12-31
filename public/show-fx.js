// Ba hiệu ứng "sân khấu" của thiệp:
//  - ShowFX.open(xong): bấm "Mở vé" -> pha lê xoay nhanh, toả tia cầu vồng, loé sáng rồi chuyển màn
//  - vé mời: nghiêng nhẹ theo chuột, vệt hologram chạy theo (điện thoại: nghiêng theo cảm biến của máy)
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

  // ---------- vé nghiêng theo điện thoại ----------
  // Android: có tín hiệu cảm biến là chạy luôn. iPhone: Safari bắt xin phép từ một cú chạm, nên khách chạm vào vé để bật.
  // Trình duyệt chỉ cho dùng cảm biến trên https. Không có / không cho phép thì kéo ngón tay trên vé để nghiêng.
  if (ticket && !reduce && matchMedia('(pointer: coarse)').matches) {
    const hint = document.querySelector('[data-hint="ticket-gyro"]');
    const RANGE = 16, RAD = Math.PI / 180;                 // nghiêng máy 16 độ là vé nghiêng hết cỡ
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const wrap = (d) => ((d + 540) % 360) - 180;
    const DRAG = 'Kéo ngang trên vé để vé lấp lánh';
    let alive = false, base = null, lastEv = 0, tried = 0, tx = 0, ty = 0, x = 0, y = 0, raf = 0, lastDraw = 0;

    const showHint = (text) => { if (hint) { hint.textContent = text; hint.classList.add('ready'); } };
    const hintDone = () => { if (window.Hints) window.Hints.done('ticket-gyro'); };
    function draw(t) {
      raf = 0;
      const k = 1 - Math.exp(-Math.min(100, t - lastDraw || 16) / 90); lastDraw = t;   // làm mượt theo thời gian, máy nào cũng như nhau
      x += (tx - x) * k; y += (ty - y) * k;
      ticket.style.setProperty('--rx', `${(-y * 9).toFixed(2)}deg`);
      ticket.style.setProperty('--ry', `${(x * 13).toFixed(2)}deg`);
      ticket.style.setProperty('--fx', `${(clamp(x + y * 0.5) * 85).toFixed(1)}%`);
      ticket.style.setProperty('--fo', (0.45 + 0.55 * Math.min(1, Math.hypot(x, y))).toFixed(2));
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.004) raf = requestAnimationFrame(draw);
    }
    function onTilt(e) {
      if (e.beta == null || e.gamma == null) return;
      if (!alive) { alive = true; showHint('Nghiêng điện thoại để vé lấp lánh'); }
      if (document.body.dataset.screen !== 's-event') { base = null; return; }
      // đổi sang hướng trọng lực: cầm máy dựng đứng thì beta / gamma nhảy loạn, còn hướng trọng lực thì không
      const b = e.beta * RAD, g = e.gamma * RAD, gx = Math.cos(b) * Math.sin(g), gy = Math.sin(b), gz = Math.cos(b) * Math.cos(g);
      const a = ((screen.orientation && screen.orientation.angle) || 0) * RAD;      // xoay ngang màn hình
      const sx = gx * Math.cos(a) + gy * Math.sin(a), sy = gy * Math.cos(a) - gx * Math.sin(a);
      const h = Math.asin(clamp(sx)) / RAD, v = Math.atan2(sy, gz) / RAD, t = e.timeStamp;
      if (!base) {
        base = { h, v }; lastEv = t;
        ticket.classList.add('gyro');
      }
      const dt = Math.min(0.1, (t - lastEv) / 1000); lastEv = t;
      const dh = wrap(h - base.h), dv = wrap(v - base.v), back = 1 - Math.exp(-dt / 5);
      base.h += dh * back; base.v += dv * back;            // giữ yên tư thế mới vài giây thì vé tự về thẳng
      tx = clamp(dh / RANGE); ty = clamp(dv / RANGE);
      if (Math.hypot(tx, ty) > 0.4 && (tried += dt) > 1.2) hintDone();
      if (!raf) raf = requestAnimationFrame(draw);
    }
    addEventListener('deviceorientation', onTilt);

    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      showHint('Chạm vào vé để bật nghiêng theo điện thoại');
      const ask = (e) => {
        if (e.target.closest('button, a')) return;         // bấm nút trên vé thì không hỏi
        ticket.removeEventListener('click', ask);
        if (alive) return;                                 // cảm biến đang chạy rồi (Android)
        DOE.requestPermission().then((r) => {
          if (r !== 'granted') return showHint(DRAG);
          removeEventListener('deviceorientation', onTilt); addEventListener('deviceorientation', onTilt);
          setTimeout(() => { if (!alive) showHint(DRAG); }, 1500);
        }).catch(() => showHint(DRAG));
      };
      ticket.addEventListener('click', ask);
    } else showHint(DRAG);

    // chưa có cảm biến: vé nghiêng theo ngón tay đang kéo
    let x0 = 0;
    ticket.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    ticket.addEventListener('pointermove', (e) => {
      if (alive || e.pointerType !== 'touch') return;
      const b = ticket.getBoundingClientRect();
      if (Math.abs(e.clientX - x0) < 8) return;
      ticket.classList.add('gyro');
      tx = clamp((e.clientX - b.left) / b.width * 2 - 1); ty = clamp((e.clientY - b.top) / b.height * 2 - 1) * 0.5;
      if (Math.abs(e.clientX - x0) > 60) hintDone();
      if (!raf) raf = requestAnimationFrame(draw);
    });
    const release = () => { if (alive) return; tx = ty = 0; if (!raf) raf = requestAnimationFrame(draw); };
    for (const n of ['pointerup', 'pointercancel']) ticket.addEventListener(n, release);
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
