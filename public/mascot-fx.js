// Tương tác với nhân vật: chạm để đổi biểu cảm + nhún nhảy + bắn tim/sao/nốt nhạc + bong bóng thoại,
// mắt nhìn theo ngón tay/con trỏ, và banner gợi ý "chạm vào mình" cho tới lần chạm đầu tiên.
// Áp dụng cho mọi phần tử có thuộc tính data-mascot (nội dung SVG do character.js vẽ).
(function () {
  const C = window.Character;
  if (!C || !C.face) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'cp_mascot_tapped';

  const REACTIONS = [
    { face: 'laugh', move: 'jump', fx: 'note', say: ['Hihi, nhột quá!', 'Chạm nữa đi!'] },
    { face: 'love', move: 'squish', fx: 'heart', say: ['Cảm ơn bạn đã đến! 💖', 'Thương bạn nhiều!'] },
    { face: 'surprised', move: 'shake', fx: 'star', say: ['Ơ! Bất ngờ chưa?', 'Hả? Gì đó?'] },
    { face: 'cool', move: 'spin', fx: 'sparkle', say: ['Tốt nghiệp rồi nha 😎', 'Ngầu chưa?'] },
    { face: 'star', move: 'jump', fx: 'star', say: ['CLEAR! ✨', 'Qua môn hết rồi!'] },
    { face: 'shy', move: 'squish', fx: 'heart', say: ['Đừng chọc mình mà >///<', 'Ngại quá à…'] },
    { face: 'happy', move: 'wiggle', fx: 'note', say: ['Nhớ đến dự nha!', 'Hẹn gặp bạn ở lễ tốt nghiệp!'] },
  ];
  const DIZZY = { face: 'dizzy', move: 'wobble', fx: 'star', say: ['Chóng mặt quá… 😵', 'Từ từ thôi mà!'] };

  const MOVES = {
    jump: [[{ transform: 'none' }, { transform: 'translateY(5%) scale(1.08,.9)', offset: .15 }, { transform: 'translateY(-20%) scale(.95,1.06)', offset: .5 },
      { transform: 'translateY(0) scale(1.05,.95)', offset: .8 }, { transform: 'none' }], 650],
    squish: [[{ transform: 'none' }, { transform: 'scale(1.16,.84)', offset: .3 }, { transform: 'scale(.92,1.1)', offset: .6 }, { transform: 'none' }], 600],
    shake: [[{ transform: 'none' }, { transform: 'translateX(-6%) rotate(-4deg)' }, { transform: 'translateX(6%) rotate(4deg)' },
      { transform: 'translateX(-4%) rotate(-2deg)' }, { transform: 'translateX(3%)' }, { transform: 'none' }], 520],
    spin: [[{ transform: 'perspective(700px) rotateY(0)' }, { transform: 'perspective(700px) rotateY(360deg)' }], 720],
    wiggle: [[{ transform: 'none' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'none' }], 640],
    wobble: [[{ transform: 'none' }, { transform: 'rotate(-14deg) translateX(-4%)' }, { transform: 'rotate(12deg) translateX(4%)' },
      { transform: 'rotate(-9deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], 1000],
  };
  const PARTICLES = {
    heart: { chars: ['♥', '♥', '❤'], colors: ['#ff4f8b', '#ff8ad8', '#ffb3d9'] },
    note: { chars: ['♪', '♫', '♬'], colors: ['#7fe9ff', '#c9b6ff', '#ff8ad8', '#ffd36b'] },
    star: { chars: ['★', '✦'], colors: ['#ffd36b', '#fff2b3', '#7fe9ff'] },
    sparkle: { chars: ['✦', '✧', '★'], colors: ['#b8ffdf', '#7fe9ff', '#ff8ad8', '#ffd36b'] },
  };

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const state = new WeakMap(); // container -> { timer, bubble, order, i, taps }

  function stateOf(el) {
    let s = state.get(el);
    if (!s) {
      s = { order: shuffle(REACTIONS.slice()), i: 0, taps: [], timer: 0, bubble: null };
      state.set(el, s);
    }
    return s;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- phản ứng khi chạm ----------
  function react(el, x, y) {
    const svg = el.querySelector('svg.char');
    if (!svg) return;
    const s = stateOf(el);
    const now = Date.now();
    s.taps = s.taps.filter((t) => now - t < 2500).concat(now);
    let r;
    if (s.taps.length >= 5 || now < (s.dizzyUntil || 0)) { r = DIZZY; s.taps = []; s.dizzyUntil = now + 2400; } // còn chọc tiếp thì vẫn chóng mặt
    else { r = s.order[s.i++ % s.order.length]; if (s.i % s.order.length === 0) shuffle(s.order); }

    setFace(svg, r.face);
    clearTimeout(s.timer);
    s.timer = setTimeout(() => restoreFace(svg), r === DIZZY ? 2400 : 1700);

    if (!reduce) {
      const [frames, dur] = MOVES[r.move];
      svg.animate(frames, { duration: dur, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      burst(el, r.fx, x, y);
    }
    say(el, s, pick(r.say));
    if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
    markTapped();
  }

  const original = new WeakMap();
  function setFace(svg, type) {
    const g = svg.querySelector('.face');
    if (!g) return;
    if (!original.has(svg)) original.set(svg, g.outerHTML);
    g.outerHTML = C.face(type);
  }
  function restoreFace(svg) {
    const html = original.get(svg);
    const g = svg.isConnected && svg.querySelector('.face');
    if (html && g) { g.outerHTML = html; original.delete(svg); }
  }

  function burst(el, kind, x, y) {
    const p = PARTICLES[kind];
    const n = 9;
    for (let k = 0; k < n; k++) {
      const s = document.createElement('span');
      s.className = 'mfx-p';
      s.textContent = pick(p.chars);
      s.style.color = pick(p.colors);
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.fontSize = (14 + Math.random() * 14) + 'px';
      el.appendChild(s);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3; // hướng lên trên là chính
      const d = 60 + Math.random() * 70;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const rot = (Math.random() - 0.5) * 120;
      s.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px)) scale(1.15) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 30}px)) scale(.8) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }

  function say(el, s, text) {
    if (!s.bubble || !s.bubble.isConnected) {
      s.bubble = document.createElement('div');
      s.bubble.className = 'mfx-bubble';
      s.bubble.setAttribute('aria-live', 'polite');
      el.appendChild(s.bubble);
    }
    const b = s.bubble;
    b.textContent = text;
    b.classList.add('show');
    if (!reduce) b.animate([{ transform: 'translateX(-50%) scale(.6)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.06)', opacity: 1, offset: .6 },
      { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    clearTimeout(b._t);
    b._t = setTimeout(() => b.classList.remove('show'), 1900);
  }

  // ---------- banner gợi ý ----------
  function markTapped() {
    if (localStorage.getItem(KEY)) return;
    try { localStorage.setItem(KEY, '1'); } catch {}
    document.querySelectorAll('.tap-hint').forEach((h) => h.classList.add('done'));
  }
  if (localStorage.getItem(KEY)) document.documentElement.classList.add('mascot-tapped');

  // ---------- sự kiện ----------
  function setupContainers() {
    document.querySelectorAll('[data-mascot]').forEach((el) => {
      if (el.dataset.mascotReady) return;
      el.dataset.mascotReady = '1';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'Chạm vào nhân vật để xem biểu cảm');
    });
  }
  setupContainers();

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-mascot]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX ? e.clientX - r.left : r.width / 2;
    const y = e.clientY ? e.clientY - r.top : r.height * 0.4;
    react(el, x, y);
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('[data-mascot]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    const r = el.getBoundingClientRect();
    react(el, r.width / 2, r.height * 0.4);
  }, true);

  // ---------- mắt nhìn theo ----------
  let lastMove = 0, px = 0, py = 0, rafId = 0;
  function look(dxFn) {
    document.querySelectorAll('[data-mascot]').forEach((el) => {
      const svg = el.querySelector('svg.char');
      if (!svg || !el.offsetParent) return;
      const [lx, ly] = dxFn(el);
      svg.style.setProperty('--lx', lx.toFixed(2));
      svg.style.setProperty('--ly', ly.toFixed(2));
    });
  }
  const toward = (el) => {
    const r = el.getBoundingClientRect();
    const dx = (px - (r.left + r.width / 2)) / 220, dy = (py - (r.top + r.height * 0.4)) / 260;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    return [clamp(dx) * 5, clamp(dy) * 4];
  };
  // ngón tay: chỉ nhìn về chỗ vừa chạm (không theo từng chuyển động khi cuộn, đỡ tốn CPU)
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    px = e.clientX; py = e.clientY; lastMove = Date.now();
    look(toward);
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY; lastMove = Date.now();
    if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; look(toward); });
  }, { passive: true });

  // không có ngón tay/con trỏ một lúc thì tự liếc xung quanh
  if (!reduce) setInterval(() => {
    if (Date.now() - lastMove < 4000 || document.hidden) return;
    const r = Math.random();
    const dir = r < 0.35 ? [0, 0] : [(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6];
    look(() => dir);
  }, 2600);
})();
