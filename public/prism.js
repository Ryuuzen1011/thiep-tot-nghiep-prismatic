// Khối pha lê cạnh chữ PRISMATIC (màn mở đầu): kim tự tháp 3D vẽ bằng SVG, tự xoay quanh trục đứng.
// Kéo ngang (chuột / ngón tay) để xoay, thả tay thì xoay theo đà rồi về tốc độ thường.
// Chỉ vẽ khi màn mở đầu đang hiện. Không có JS thì hình tam giác tĩnh trong index.html vẫn hiển thị.
(function () {
  const box = document.querySelector('.prism-box');
  const svg = box && box.querySelector('.prism');
  const screen = document.getElementById('s-intro');
  if (!svg || !screen) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SPIN = 0.9;           // tốc độ tự xoay (rad/giây): ~7 giây/vòng
  const TILT = 0.3;           // nghiêng xuống một chút để thấy chiều sâu
  const R = 30, TOP = -27, BASE = 21, CX = 32, CY = 30;
  const LIGHT = [-0.45, -0.5, -0.74];
  const HOLO = [[255, 138, 216], [201, 182, 255], [127, 233, 255], [184, 255, 223], [255, 211, 107]];

  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n) => { const p = document.createElementNS(NS, 'polygon'); p.setAttribute('stroke-linejoin', 'round'); g.appendChild(p); return p; };
  const g = document.createElementNS(NS, 'g');
  const polys = Array.from({ length: 5 }, mk);
  svg.replaceChildren(g);

  // màu hologram theo vị trí t (0 → 1, lặp vòng), pha thêm trắng theo độ sáng
  function holo(t, white) {
    const x = (((t % 1) + 1) % 1) * HOLO.length, i = Math.floor(x), f = x - i;
    const a = HOLO[i], b = HOLO[(i + 1) % HOLO.length];
    return `rgb(${a.map((v, k) => { const c = v + (b[k] - v) * f; return Math.round(c + (255 - c) * white); }).join(',')})`;
  }

  const ct = Math.cos(TILT), st = Math.sin(TILT);
  // y hướng xuống, z hướng vào trong màn hình
  const turn = (x, y, z) => [x, y * ct - z * st, y * st + z * ct];

  function draw(a) {
    const apex = turn(0, TOP, 0);
    const base = [0, 1, 2, 3].map((i) => { const t = a + i * Math.PI / 2; return turn(Math.cos(t) * R, BASE, Math.sin(t) * R); });
    const faces = base.map((p, i) => ({ pts: [apex, p, base[(i + 1) % 4]], hue: i / 4 }));
    faces.push({ pts: base, hue: 0.5 });
    const mid = turn(0, BASE / 2, 0);
    faces.forEach((f) => {
      const [p, q, r] = f.pts;
      const u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const len = Math.hypot(...n) || 1;
      const out = n.reduce((s, v, k) => s + v * (p[k] - mid[k]), 0) < 0 ? -1 : 1; // pháp tuyến luôn hướng ra ngoài
      n = n.map((v) => v * out / len);
      f.front = n[2] < 0;
      f.lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      f.shift = n[0] * 0.22;
    });
    // mặt sau vẽ trước, mặt trước trong suốt đè lên nên nhìn xuyên thấy cạnh phía sau
    faces.sort((x, y) => x.front - y.front).forEach((f, i) => {
      const el = polys[i];
      el.setAttribute('points', f.pts.map(([x, y]) => `${(CX + x).toFixed(2)},${(CY + y).toFixed(2)}`).join(' '));
      el.setAttribute('fill', holo(f.hue + f.shift, f.front ? f.lit * f.lit * 0.35 : 0));
      el.setAttribute('fill-opacity', f.front ? '.84' : '.7');
      el.setAttribute('stroke', '#fff');
      el.setAttribute('stroke-opacity', f.front ? '.95' : '.35');
      el.setAttribute('stroke-width', f.front ? '1.6' : '1');
    });
  }

  const idle = reduce ? 0 : SPIN;
  let angle = 0.5, speed = idle, drag = null, last = 0, raf = 0;

  function frame(t) {
    raf = 0;
    if (document.hidden || !screen.classList.contains('active')) { last = 0; return; }
    const fps = (window.Perf && window.Perf.fps) || 60;
    if (!last || t - last >= 1000 / fps - 4) {
      const dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t;
      if (!drag) {
        angle += speed * dt;
        speed += (idle - speed) * Math.min(1, dt * 1.6);
      }
      draw(angle);
    }
    if (drag || idle || Math.abs(speed) > 0.01) raf = requestAnimationFrame(frame); else last = 0;
  }
  window.Prism = { burst() { if (!reduce) { speed = 18; wake(); } } }; // show-fx.js gọi khi bấm "Mở vé"
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  box.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    speed = 0;
    try { box.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ }
    box.classList.add('dragging');
    wake();
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = (e.clientX - drag.x) * 0.03; // mặt trước đi theo hướng kéo
    const dt = Math.max(e.timeStamp - drag.t, 1) / 1000;
    angle += d;
    speed = Math.max(-14, Math.min(14, speed * 0.5 + (d / dt) * 0.5));
    drag.x = e.clientX; drag.t = e.timeStamp;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.t > 120) speed = 0; // giữ yên rồi mới thả: không có đà
    drag = null;
    box.classList.remove('dragging');
    wake();
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);

  document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(screen, { attributes: true, attributeFilter: ['class'] });
  draw(angle);
  wake();
})();
