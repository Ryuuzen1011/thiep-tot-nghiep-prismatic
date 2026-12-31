(function () {
  const C = window.Character;
  const CFG = window.INVITE;
  const $ = (s) => document.querySelector(s);
  const LS = { char: 'cp_char', unlocked: 'cp_unlocked', rsvp: 'cp_rsvp' };

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const state = {
    char: { ...C.DEFAULT, ...load(LS.char, {}) },
    unlocked: new Set([...C.BASE_UNLOCKED, ...load(LS.unlocked, [])]),
    rsvp: load(LS.rsvp, null), // { id, name, attending, guests, phone, message }
    tab: 'hat',
  };

  const traitLabel = (key) => {
    const [g, id] = key.split(':');
    return (C.TRAITS[g] || []).find((t) => t.id === id)?.label || id;
  };

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------- navigation ----------
  // Mỗi lần chuyển màn đều ghi vào lịch sử trình duyệt, nên nút "‹ Quay lại", nút Back của trình duyệt
  // và cử chỉ vuốt quay lại trên điện thoại đều đưa khách về màn trước (vé, setlist…) thay vì thoát trang.
  const BACKABLE = ['s-event', 's-lab', 's-rsvp', 's-done'];
  function go(id, opts = {}) {
    if (id !== 's-story') clearTimeout(timer); // rời setlist thì dừng tự chuyển slide
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    document.body.dataset.screen = id; // style.css dời quả cầu disco theo từng màn
    window.scrollTo(0, 0);
    $('#btn-nav-back').hidden = !BACKABLE.includes(id);
    if (opts.push !== false && history.state?.screen !== id) history.pushState({ screen: id }, '');
    if (id === 's-lab') renderLab();
    if (id === 's-rsvp') fillRsvp();
    if (id === 's-done') renderDone();
  }
  history.replaceState({ screen: 's-intro' }, '');
  document.body.dataset.screen = 's-intro';
  window.addEventListener('popstate', (e) => {
    const id = e.state?.screen || 's-intro';
    if (id === 's-done' && !state.rsvp) return go('s-rsvp', { push: false });
    go(id, { push: false });
    if (id === 's-story') startStory();
  });
  $('#btn-nav-back').onclick = () => history.back();

  // ---------- hiển thị nhân vật ----------
  // Mặc định vẽ 2D (character.js). mascot3d.js thay window.CharView bằng bản 3D khi máy hỗ trợ WebGL,
  // rồi phát sự kiện 'charview-ready' để vẽ lại các màn đang mở.
  window.CharView = window.CharView || {
    show: (el, ch) => { el.innerHTML = C.render(ch); },
    thumb: (ch) => C.render(ch, { static: true }),
    image: null,
  };
  const V = () => window.CharView;
  const INTRO_LOOK = { color: 'lilac', face: 'dot', hat: 'grad', outfit: 'gown', aura: 'none', item: 'diploma' };
  window.addEventListener('charview-ready', () => {
    V().show($('#intro-char'), INTRO_LOOK, { intro: true });
    const cur = document.querySelector('.screen.active')?.id;
    if (cur === 's-lab') renderLab();
    if (cur === 's-rsvp') $('#rsvp-mini').innerHTML = V().thumb(state.char);
    if (cur === 's-done' && state.rsvp) V().show($('#card-char'), state.char);
  });

  // ---------- intro ----------
  $('#intro-name').textContent = CFG.graduate;
  V().show($('#intro-char'), INTRO_LOOK, { intro: true });
  if (state.rsvp) $('#btn-review').classList.remove('hidden');
  $('#btn-start').onclick = () => {
    const enter = () => { go('s-story'); startStory(); };
    if (window.ShowFX) window.ShowFX.open(enter); else enter();
  };
  $('#btn-review').onclick = () => go('s-done');

  // ---------- story ----------
  const DUR = 7000;
  let idx = 0, timer = null;
  const bars = $('#bars');
  bars.innerHTML = CFG.stats.map(() => '<i><b></b></i>').join('');

  function startStory() { idx = 0; showSlide(); }

  function showSlide() {
    clearTimeout(timer);
    const s = CFG.stats[idx];
    [...bars.children].forEach((b, i) => {
      b.className = i < idx ? 'done' : '';
      b.style.setProperty('--dur', DUR + 'ms');
    });
    void bars.offsetWidth; // restart animation
    bars.children[idx].className = 'run';

    let unlockHtml = '';
    if (s.unlock) {
      const [g, id] = s.unlock.split(':');
      const fresh = !state.unlocked.has(s.unlock);
      state.unlocked.add(s.unlock);
      save(LS.unlocked, [...state.unlocked]);
      const preview = V().thumb({ ...C.DEFAULT, color: state.char.color, [g]: id });
      unlockHtml = `<div class="unlock"><div class="mini">${preview}</div><div>
        <small>${fresh ? 'TRAIT MỚI ĐƯỢC MỞ KHOÁ' : 'ĐÃ MỞ KHOÁ'}</small><b>⭐ ${traitLabel(s.unlock)}</b></div></div>`;
    }
    // hai nhóm: con số | lời kể. Xếp dọc bình thường, điện thoại cầm ngang thì nằm cạnh nhau (style.css)
    $('#slide').innerHTML = `<div class="sl-num">
      <div class="kicker">${esc(s.kicker)}</div>
      <div class="big-value" data-v="${esc(s.value)}"><i aria-hidden="true">${esc(s.value)}</i><b>${esc(s.value)}</b></div>
      <div class="unit">${esc(s.unit)}</div></div><div class="sl-txt">
      <p>${esc(s.text)}</p>
      ${s.badge ? `<div class="clear-badge" role="img" aria-label="${esc(s.badge)}"><div class="cb-plate">
        <span class="cb-check" aria-hidden="true">✔</span><span class="cb-text">${esc(s.badge)}</span></div></div>` : ''}
      ${unlockHtml}</div>`;
    $('#slide').style.animation = 'none'; void $('#slide').offsetWidth; $('#slide').style.animation = 'enter .45s';
    countUp($('#slide .big-value'));
    timer = setTimeout(next, DUR);
  }

  // Đếm số kiểu Việt Nam: '1.640' (dấu chấm hàng nghìn), '4,5' (dấu phẩy thập phân)
  function countUp(el) {
    const raw = el.dataset.v;
    if (!/^\d[\d.]*(,\d+)?$/.test(raw) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dec = (raw.split(',')[1] || '').length;
    const target = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
    if (!target) return;
    const fmtNum = { minimumFractionDigits: dec, maximumFractionDigits: dec };
    const layers = [...el.children]; // lớp viền màu + lớp chữ chuyển màu
    const show = (txt) => layers.forEach((l) => { l.textContent = txt; });
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(Math.max((t - t0) / 900, 0), 1);
      show((target * (1 - Math.pow(1 - p, 3))).toLocaleString('vi-VN', fmtNum));
      if (p < 1) requestAnimationFrame(step); else show(el.dataset.v);
    };
    requestAnimationFrame(step);
  }

  function next() { if (idx < CFG.stats.length - 1) { idx++; showSlide(); } else endStory(); }
  function prev() { if (idx > 0) { idx--; showSlide(); } else showSlide(); }
  function endStory() { clearTimeout(timer); go('s-event'); }
  $('#tap-next').onclick = next;
  $('#tap-prev').onclick = prev;
  $('#btn-skip').onclick = endStory;
  document.addEventListener('keydown', (e) => {
    if (!$('#s-story').classList.contains('active')) return;
    if (e.key === 'ArrowRight' || e.key === ' ') next();
    if (e.key === 'ArrowLeft') prev();
  });

  // ---------- event ----------
  const eventDate = new Date(CFG.eventISO);
  $('#ev-name').textContent = CFG.graduate;
  const studyInfo = [CFG.className && `Lớp ${CFG.className}`, CFG.major, CFG.school].filter(Boolean).join(' · ');
  $('#ev-school').textContent = studyInfo;
  $('#ev-time').textContent = CFG.timeText;
  $('#ev-venue').textContent = CFG.venue;
  $('#ev-address').textContent = CFG.address;
  $('#ev-map').href = CFG.mapUrl;
  $('#btn-to-lab').onclick = () => go('s-lab');
  $('#btn-replay').onclick = () => go('s-intro'); // về trang đầu có Mochi, khách bấm "Mở vé" để xem lại setlist
  $('#btn-view-ticket').onclick = () => go('s-event');

  function tick() {
    let d = Math.max(0, eventDate - Date.now()) / 1000;
    const parts = [[Math.floor(d / 86400), 'ngày'], [Math.floor(d / 3600) % 24, 'giờ'], [Math.floor(d / 60) % 60, 'phút'], [Math.floor(d) % 60, 'giây']];
    // chỉ đổi chữ số, không dựng lại HTML mỗi giây
    const cd = $('#countdown');
    if (cd.children.length !== parts.length) cd.innerHTML = parts.map(([, l]) => `<div><b></b><span>${l}</span></div>`).join('');
    parts.forEach(([v], i) => { const b = cd.children[i].firstChild; if (b.textContent !== String(v)) b.textContent = v; });
  }
  tick(); setInterval(tick, 1000);

  window.RsvpApi.stats().then((s) => {
    if (s && s.confirmed > 0) $('#ev-stats').textContent = `🎉 Đã có ${s.confirmed} lượt xác nhận sẽ đến (${s.people} người).`;
  }).catch(() => {});

  // ---------- lab ----------
  $('#tabs').innerHTML = Object.keys(C.TRAITS).map((g) =>
    `<button type="button" role="tab" data-g="${g}">${C.GROUP_LABELS[g]}</button>`).join('');
  $('#tabs').onclick = (e) => { const g = e.target.dataset.g; if (g) { state.tab = g; renderLab(); } };

  function renderLab() {
    V().show($('#lab-preview'), state.char);
    document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.g === state.tab));
    const g = state.tab;
    $('#options').innerHTML = C.TRAITS[g].map((t) => {
      const key = `${g}:${t.id}`;
      const locked = !state.unlocked.has(key);
      const sel = state.char[g] === t.id;
      const visual = g === 'color'
        ? `<span class="dot" style="background:${C.COLORS[t.id]}"></span>`
        : V().thumb({ ...state.char, [g]: t.id });
      return `<button type="button" class="opt ${g === 'color' ? 'swatch' : ''} ${sel ? 'sel' : ''} ${locked ? 'locked' : ''}"
        data-id="${t.id}" ${locked ? 'aria-disabled="true"' : ''} title="${locked ? 'Xem stat để mở khoá' : t.label}">
        ${t.rare ? `<span class="badge">${locked ? '🔒' : '⭐'}</span>` : ''}${visual}<span>${g === 'color' ? '' : t.label}</span></button>`;
    }).join('');
  }

  $('#options').onclick = (e) => {
    const btn = e.target.closest('.opt');
    if (!btn) return;
    if (btn.classList.contains('locked')) return toast('🔒 Trait này được mở khoá trong phần stat');
    state.char[state.tab] = btn.dataset.id;
    save(LS.char, state.char);
    renderLab();
  };

  $('#btn-random').onclick = () => {
    for (const g of Object.keys(C.TRAITS)) {
      const pool = C.TRAITS[g].filter((t) => state.unlocked.has(`${g}:${t.id}`));
      state.char[g] = pool[Math.floor(Math.random() * pool.length)].id;
    }
    save(LS.char, state.char);
    renderLab();
  };
  $('#btn-to-rsvp').onclick = () => go('s-rsvp');

  // ---------- rsvp ----------
  let attending = null, guests = 1;
  const choices = $('#f-attending');

  function setAttending(v) {
    attending = v;
    [...choices.children].forEach((b) => b.classList.toggle('sel', b.dataset.v === v));
    $('#guests-wrap').classList.toggle('hidden', v === 'no');
  }
  function setGuests(n) { guests = Math.min(10, Math.max(1, n)); $('#g-val').textContent = guests; }

  choices.onclick = (e) => { if (e.target.dataset.v) setAttending(e.target.dataset.v); };
  $('#g-minus').onclick = () => setGuests(guests - 1);
  $('#g-plus').onclick = () => setGuests(guests + 1);
  $('#btn-back-lab').onclick = () => go('s-lab');

  function fillRsvp() {
    $('#rsvp-mini').innerHTML = V().thumb(state.char);
    const r = state.rsvp;
    if (r) {
      $('#f-name').value = r.name || '';
      $('#f-phone').value = r.phone || '';
      $('#f-message').value = r.message || '';
      setAttending(r.attending);
      setGuests(r.guests || 1);
    }
    $('#btn-submit').textContent = r ? 'Cập nhật xác nhận' : 'Gửi xác nhận';
  }

  $('#rsvp-form').onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#f-error');
    const name = $('#f-name').value.trim();
    err.textContent = '';
    if (!name) { err.textContent = 'Bạn nhập tên giúp mình nhé.'; return $('#f-name').focus(); }
    if (!attending) { err.textContent = 'Chọn giúp mình là bạn có đến không nha.'; return; }

    const payload = {
      id: state.rsvp?.id,
      name,
      phone: $('#f-phone').value.trim(),
      message: $('#f-message').value.trim(),
      attending,
      guests: attending === 'no' ? 0 : guests,
      character: state.char,
    };
    const btn = $('#btn-submit');
    btn.disabled = true; btn.textContent = 'Đang gửi…';
    try {
      const data = await window.RsvpApi.save(payload);
      state.rsvp = { ...payload, id: data.id };
      save(LS.rsvp, state.rsvp);
      go('s-done');
      if (attending !== 'no' && window.ShowFX) window.ShowFX.confetti();
    } catch (ex) {
      err.textContent = ex.message || 'Có lỗi xảy ra, thử lại nhé.';
    } finally {
      btn.disabled = false; btn.textContent = state.rsvp ? 'Cập nhật xác nhận' : 'Gửi xác nhận';
    }
  };

  // ---------- done ----------
  const STATUS = {
    yes: (g) => `✅ Sẽ tham dự${g > 1 ? ` · ${g} người` : ''}`,
    maybe: () => '🤔 Có thể tham dự',
    no: () => '💌 Không đến được, nhưng vẫn gửi lời chúc',
  };

  function renderDone() {
    const r = state.rsvp;
    if (!r) return go('s-rsvp');
    V().show($('#card-char'), state.char);
    $('#card-name').textContent = r.name;
    $('#card-status').textContent = STATUS[r.attending](r.guests);
    $('#card-ev').textContent = `Lễ tốt nghiệp của ${CFG.graduate} · ${CFG.timeText} · ${CFG.venue}`;
    $('#btn-cal').classList.toggle('hidden', r.attending === 'no');
    $('#btn-cal').href = calendarUrl();
  }

  function calendarUrl() {
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const end = new Date(eventDate.getTime() + 3 * 3600 * 1000);
    const q = new URLSearchParams({
      action: 'TEMPLATE',
      text: `Lễ tốt nghiệp của ${CFG.graduate} 🎓`,
      dates: `${fmt(eventDate)}/${fmt(end)}`,
      location: `${CFG.venue}, ${CFG.address}`,
      details: `${studyInfo}\n${location.href.split(/[?#]/)[0]}`,
    });
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  $('#btn-edit').onclick = () => go('s-lab');
  $('#btn-download').onclick = downloadCard;

  async function downloadCard() {
    const r = state.rsvp;
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d');

    // Mỗi theme có thể ghi đè màu ảnh thẻ qua window.CARD_THEME (xem prismatic/index.html)
    const T = Object.assign({
      bg: [[0, '#134F5A'], [.6, '#0E3346'], [1, '#0B2A3C']], dots: 'rgba(163,255,63,.18)',
      title: '🏁 CHECKPOINT CLEARED', titleFont: '"Baloo 2", sans-serif', stroke: '#05202A', status: '#A3FF3F',
      file: 'checkpoint-tot-nghiep.png',
    }, window.CARD_THEME);
    const grad = x.createLinearGradient(0, 0, W, H);
    for (const [at, c] of T.bg) grad.addColorStop(at, c);
    x.fillStyle = grad; x.fillRect(0, 0, W, H);
    x.fillStyle = T.dots;
    for (let i = 20; i < W; i += 44) for (let j = 20; j < H; j += 44) { x.beginPath(); x.arc(i, j, 3, 0, 7); x.fill(); }

    const img = new Image();
    if (V().image) img.src = await V().image(state.char, 600, 720); // ảnh nhân vật 3D
    else img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(C.render(state.char, { static: true }).replace('<svg ', '<svg width="600" height="720" '));
    await img.decode();
    x.drawImage(img, (W - 600) / 2, 150, 600, 720);

    await document.fonts.ready;
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.font = `800 54px ${T.titleFont}`;
    x.fillText(T.title, W / 2, 110);
    x.font = `800 96px ${T.titleFont}`;
    x.lineWidth = 14; x.strokeStyle = T.stroke; x.lineJoin = 'round';
    x.strokeText(r.name, W / 2, 1000, W - 100); x.fillText(r.name, W / 2, 1000, W - 100);
    x.font = '700 46px "Be Vietnam Pro", sans-serif';
    x.fillStyle = T.status;
    x.fillText(STATUS[r.attending](r.guests), W / 2, 1085, W - 100);
    x.fillStyle = '#fff';
    x.font = '500 36px "Be Vietnam Pro", sans-serif';
    x.fillText(`Lễ tốt nghiệp của ${CFG.graduate}`, W / 2, 1175, W - 100);
    x.fillText(`${CFG.timeText}`, W / 2, 1225, W - 100);
    x.fillText(`${CFG.venue}`, W / 2, 1275, W - 100);

    const a = document.createElement('a');
    a.download = T.file;
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();
