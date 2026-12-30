// Trình phát nhạc nền: nút nổi góc phải dưới + bảng điều khiển (phát/tạm dừng, tua, âm lượng, tắt tiếng).
// Cấu hình trong config.js -> INVITE.music
(function () {
  const M = window.INVITE && window.INVITE.music;
  if (!M || !M.src) return;

  // ---------- trạng thái lưu lại ----------
  const KEY = 'cp_music';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const pref = (() => {
    const d = { on: true, vol: clamp(M.volume ?? 0.5, 0, 1), muted: false };
    try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? { ...d, ...v } : d; }
    catch { return d; }
  })();
  const savePref = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch {} };

  const audio = new Audio();
  audio.src = M.src;
  audio.loop = true;
  audio.preload = 'metadata';
  audio.muted = pref.muted;

  // ---------- Web Audio: phân tích phổ (spectrum.js) + âm lượng trên iPhone ----------
  // iOS bỏ qua audio.volume, nên trên Safari/Firefox nhạc được dẫn qua GainNode để chỉnh âm lượng.
  // Chrome/Edge: chỉ "nghe trộm" qua captureStream để vẽ phổ, nhạc vẫn phát trực tiếp như cũ.
  // Chỉ nối thẻ audio vào Web Audio khi AudioContext đã chạy, để không bao giờ làm mất tiếng.
  const volumeLocked = (() => { const a = new Audio(); try { a.volume = 0.5; } catch {} return a.volume !== 0.5; })();
  const canCapture = !/firefox/i.test(navigator.userAgent) && typeof audio.captureStream === 'function';
  let actx = null, analyser = null, beatAn = null, gain = null, routed = false, sink = false, streamSrc = null, trackId = null;

  function ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!actx) {
      try {
        actx = new AC();
        analyser = actx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.72;
        // analyser thứ hai để bắt nhịp: không làm mượt, phản ứng ngay theo từng tiếng trống
        beatAn = actx.createAnalyser();
        beatAn.fftSize = 1024;
        beatAn.smoothingTimeConstant = 0;
        actx.addEventListener('statechange', connectAudio);
      } catch (err) { actx = null; return; }
    }
    if (actx.state !== 'running') actx.resume().then(connectAudio, () => {});
  }

  function connectAudio() {
    if (!actx || actx.state !== 'running') return;
    try {
      if (canCapture) {
        if (audio.paused) return;                         // track chỉ có khi đang phát
        const track = audio.captureStream().getAudioTracks()[0];
        if (!track || track.id === trackId) return;
        if (streamSrc) streamSrc.disconnect();
        streamSrc = actx.createMediaStreamSource(new MediaStream([track]));
        streamSrc.connect(analyser); streamSrc.connect(beatAn);
        if (!sink) {                                      // nối ra loa qua gain = 0 để analyser luôn chạy
          const silent = actx.createGain();
          silent.gain.value = 0;
          analyser.connect(silent); beatAn.connect(silent); silent.connect(actx.destination);
          sink = true;
        }
        trackId = track.id;
      } else if (!routed) {
        const src = actx.createMediaElementSource(audio);
        gain = actx.createGain();
        src.connect(gain).connect(analyser).connect(actx.destination);
        const silent = actx.createGain(); silent.gain.value = 0;
        gain.connect(beatAn); beatAn.connect(silent); silent.connect(actx.destination);
        routed = true;
        applyVolume();
        renderVolume();
      }
    } catch (err) {
      console.warn('[music] Không nối được Web Audio, bỏ qua phổ nhạc', err);
    }
  }

  // âm lượng thật = vol người chọn × hệ số fade (để fade không làm lệch thanh âm lượng)
  let fade = 0, fadeId = 0;
  function applyVolume() {
    const v = clamp(pref.vol * fade, 0, 1);
    if (routed) { audio.volume = 1; gain.gain.value = v; }
    else audio.volume = v;
  }

  window.BGMusic = {
    audio,
    get analyser() { return actx && actx.state === 'running' && (routed || trackId) ? analyser : null; },
    get beatAnalyser() { return actx && actx.state === 'running' && (routed || trackId) ? beatAn : null; },
    // độ trễ từ lúc phân tích tới lúc tiếng ra loa (giây), để hiệu ứng khớp với tai nghe thấy
    get latency() { return actx ? (actx.outputLatency || 0) + (actx.baseLatency || 0) : 0; },
    get level() { return audio.muted ? 0 : pref.vol; },   // sfx.js dùng chung âm lượng / tắt tiếng
    audible: () => !audio.paused && !audio.muted && pref.vol * fade > 0.01,
  };
  // Dùng setTimeout thay vì requestAnimationFrame: rAF bị dừng khi tab ẩn / màn hình khoá,
  // khiến lệnh tạm dừng từ màn hình khoá không bao giờ hoàn tất.
  function fadeTo(target, ms, done) {
    const id = ++fadeId, from = fade, t0 = performance.now();
    if (document.hidden || ms <= 0) { fade = target; applyVolume(); done && done(); return; }
    const step = () => {
      if (id !== fadeId) return;
      const p = Math.min((performance.now() - t0) / ms, 1);
      fade = from + (target - from) * p;
      applyVolume();
      if (p < 1) setTimeout(step, 16); else done && done();
    };
    step();
  }

  // ---------- giao diện ----------
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>',
    volHi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.5L12 5v14l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    volLo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.5L12 5v14l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.5L12 5v14l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const root = document.createElement('div');
  root.className = 'music';
  root.innerHTML = `
    <div class="music-panel" id="music-panel" role="region" aria-label="Trình phát nhạc" hidden>
      <div class="mp-head">
        <div class="mp-cover" aria-hidden="true"><span class="eq"><i></i><i></i><i></i><i></i></span></div>
        <div class="mp-meta"><b>${esc(M.title)}</b><small>${esc(M.artist)}</small></div>
        <button type="button" class="mp-icon mp-close" aria-label="Thu gọn">${ICON.close}</button>
      </div>
      <div class="mp-seek-row">
        <span class="mp-time" data-cur>0:00</span>
        <input type="range" class="mp-range mp-seek" min="0" max="1000" step="1" value="0" aria-label="Tua bài hát" />
        <span class="mp-time" data-dur>--:--</span>
      </div>
      <div class="mp-ctrl-row">
        <button type="button" class="mp-play" aria-label="Phát">${ICON.play}</button>
        <button type="button" class="mp-icon mp-mute" aria-label="Tắt tiếng">${ICON.volHi}</button>
        <input type="range" class="mp-range mp-vol" min="0" max="100" step="1" aria-label="Âm lượng" />
        <span class="mp-time mp-vol-val"></span>
      </div>
    </div>
    <div class="music-pill">
      <button type="button" class="mp-pill-open" aria-label="Mở trình phát nhạc" aria-expanded="false" aria-controls="music-panel" title="${esc(M.title)} · ${esc(M.artist)}">
        <span class="eq mini-spec" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="music-label">${esc(M.title)}</span>
      </button>
    </div>`;
  document.body.append(root);

  const q = (s) => root.querySelector(s);
  const panel = q('.music-panel'), openBtn = q('.mp-pill-open');
  const playBtns = [q('.mp-play')];
  const seek = q('.mp-seek');
  const vols = [...root.querySelectorAll('.mp-vol')], muteBtns = [...root.querySelectorAll('.mp-mute')];
  const curEl = q('[data-cur]'), durEl = q('[data-dur]'), volVal = q('.mp-vol-val');

  const fmt = (s) => {
    if (!isFinite(s)) return '--:--';
    s = Math.floor(s);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const setFill = (el, p) => el.style.setProperty('--p', `${clamp(p, 0, 1) * 100}%`);

  function renderPlay() {
    const playing = !audio.paused;
    root.classList.toggle('on', playing);
    for (const b of playBtns) {
      b.innerHTML = playing ? ICON.pause : ICON.play;
      b.setAttribute('aria-label', playing ? 'Tạm dừng nhạc' : 'Phát nhạc');
    }
    if (playing) miniSpec();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }

  // Spectrum mini trên thanh nhạc: 7 cột theo đúng dải tần của bài hát, ~20 lần/giây.
  // Chưa có bộ phân tích (vd. trình duyệt chặn) thì các cột nhún bằng animation CSS như trước.
  const spec = q('.mini-spec'), bars = [...spec.children], bins = [2, 4, 8, 16, 32, 64, 120, 220];
  let specId = 0, specData = null;
  function miniSpec() {
    clearTimeout(specId);
    const an = !audio.paused && !document.hidden ? window.BGMusic.analyser : null;
    spec.classList.toggle('live', !!an);
    if (an) {
      specData = specData && specData.length === an.frequencyBinCount ? specData : new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(specData);
      bars.forEach((b, i) => {
        let m = 0; for (let k = bins[i]; k < bins[i + 1]; k++) m = Math.max(m, specData[k]);
        b.style.transform = `scaleY(${Math.max(0.12, Math.pow(m / 255, 1.6)).toFixed(2)})`;
      });
    } else bars.forEach((b) => { b.style.transform = ''; });
    if (!audio.paused) specId = setTimeout(miniSpec, an ? 50 : 400);
  }

  function renderVolume() {
    const silent = audio.muted || pref.vol === 0;
    const pct = Math.round(pref.vol * 100);
    for (const v of vols) {
      if (document.activeElement !== v) v.value = pct;
      setFill(v, audio.muted ? 0 : pref.vol);
      v.setAttribute('aria-valuetext', audio.muted ? 'Tắt tiếng' : `${pct}%`);
    }
    volVal.textContent = audio.muted ? 'Tắt' : `${pct}%`;
    for (const b of muteBtns) {
      b.innerHTML = silent ? ICON.mute : pref.vol < 0.5 ? ICON.volLo : ICON.volHi;
      b.setAttribute('aria-label', audio.muted ? 'Bật tiếng' : 'Tắt tiếng');
      b.setAttribute('aria-pressed', String(audio.muted));
    }
    root.classList.toggle('muted', silent);
    // iPhone/iPad: chưa nối được GainNode thì thanh âm lượng không có tác dụng -> ẩn, chỉ giữ nút tắt tiếng
    root.classList.toggle('vol-locked', volumeLocked && !routed);
  }

  let dragging = false;
  function renderTime() {
    const d = audio.duration;
    durEl.textContent = fmt(d);
    if (dragging) return;
    curEl.textContent = fmt(audio.currentTime);
    const p = isFinite(d) && d > 0 ? audio.currentTime / d : 0;
    seek.value = Math.round(p * 1000);
    setFill(seek, p);
  }

  // ---------- điều khiển ----------
  async function play() {
    try {
      if (audio.paused) { fade = 0; applyVolume(); }
      await audio.play();
      fadeTo(1, 900);
    } catch (err) {
      if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') console.warn('[music] Không phát được', M.src, err);
    }
    renderPlay();
  }
  function pause() {
    if (audio.paused) return;
    fadeTo(0, 300, () => { audio.pause(); renderPlay(); });
  }
  function toggle() {
    pref.on = audio.paused;
    savePref();
    pref.on ? play() : pause();
  }
  function setVolume(v) {
    pref.vol = clamp(v, 0, 1);
    if (pref.vol > 0 && audio.muted) { audio.muted = false; pref.muted = false; }
    applyVolume(); renderVolume(); savePref();
  }
  function toggleMute() {
    if (pref.vol === 0) { pref.vol = 0.3; audio.muted = false; }
    else audio.muted = !audio.muted;
    pref.muted = audio.muted;
    applyVolume(); renderVolume(); savePref();
  }
  function setOpen(open) {
    panel.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('open', open);
  }

  playBtns.forEach((b) => b.addEventListener('click', toggle));
  openBtn.addEventListener('click', () => setOpen(panel.hidden));
  q('.mp-close').addEventListener('click', () => { setOpen(false); openBtn.focus(); });
  muteBtns.forEach((b) => b.addEventListener('click', toggleMute));
  vols.forEach((v) => v.addEventListener('input', () => setVolume(v.value / 100)));
  // mọi thao tác trên trình phát cũng là "thao tác người dùng" để khởi động Web Audio (Safari/iOS)
  root.addEventListener('pointerdown', ensureCtx);

  seek.addEventListener('input', () => {
    dragging = true;
    const p = seek.value / 1000;
    setFill(seek, p);
    curEl.textContent = fmt(p * (audio.duration || 0));
  });
  seek.addEventListener('change', () => {
    dragging = false;
    if (isFinite(audio.duration)) audio.currentTime = (seek.value / 1000) * audio.duration;
    renderTime();
  });

  // Không để phím trong trình phát lọt ra ngoài (vd. ←/→/Space đang dùng để chuyển slide story)
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setOpen(false); openBtn.focus(); }
    e.stopPropagation();
  });
  // Bấm ra ngoài thì thu gọn bảng
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !root.contains(e.target)) setOpen(false); });

  // Phím tắt toàn trang: M = tắt/bật tiếng (bỏ qua khi đang gõ chữ)
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    toggleMute();
  });

  audio.addEventListener('play', renderPlay);
  audio.addEventListener('pause', renderPlay);
  audio.addEventListener('timeupdate', renderTime);
  audio.addEventListener('durationchange', renderTime);
  audio.addEventListener('loadedmetadata', renderTime);
  audio.addEventListener('waiting', () => root.classList.add('loading'));
  audio.addEventListener('playing', () => root.classList.remove('loading'));
  audio.addEventListener('canplay', () => root.classList.remove('loading'));
  audio.addEventListener('error', () => {
    console.warn(`[music] Không tải được ${M.src}. Kiểm tra file mp3 trong public/assets/music/.`);
    root.hidden = true;
  });

  // Trình duyệt chỉ cho phát nhạc sau thao tác đầu tiên của người dùng (vd. bấm "Mở Checkpoint").
  function firstGesture(e) {
    ensureCtx();
    if (root.contains(e.target)) return; // trình phát tự xử lý
    document.removeEventListener('click', firstGesture, true);
    document.removeEventListener('keydown', firstGesture, true);
    if (pref.on && audio.paused) play();
  }
  document.addEventListener('click', firstGesture, true);
  document.addEventListener('keydown', firstGesture, true);
  // các chạm sau (vd. sau khi iOS tạm ngắt âm thanh) cũng thử chạy lại AudioContext
  document.addEventListener('touchend', ensureCtx, { capture: true, passive: true });
  audio.addEventListener('playing', connectAudio);

  // Tạm dừng khi chuyển tab / khoá màn hình, phát lại khi quay về
  let resumeOnShow = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnShow = !audio.paused;
      if (resumeOnShow) audio.pause();
    } else if (resumeOnShow) {
      resumeOnShow = false;
      if (actx && actx.state !== 'running') actx.resume().catch(() => {});
      play();
    }
  });

  // Điều khiển từ màn hình khoá / phím media của bàn phím
  if ('mediaSession' in navigator) {
    if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: M.title, artist: M.artist });
    const set = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch {} };
    set('play', () => { pref.on = true; savePref(); play(); });
    set('pause', () => { pref.on = false; savePref(); pause(); });
    set('seekto', (d) => { if (d.seekTime != null) audio.currentTime = d.seekTime; });
  }

  applyVolume();
  renderPlay();
  renderVolume();
  renderTime();
})();
