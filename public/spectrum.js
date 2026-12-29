// Spectrum nhạc ở đáy sân khấu: các cột hologram đối xứng mọc lên sau hàng khán giả, nhảy theo Stars Converge.
// Đồng thời đặt biến CSS --beat (0 → 1) theo tiếng bass để đèn sân khấu nháy theo nhịp.
//
// Lấy âm thanh từ thẻ audio của music.js (window.BGMusic.audio), theo cách an toàn nhất cho từng trình duyệt:
//  (music.js lo phần nối Web Audio an toàn cho từng trình duyệt và cung cấp window.BGMusic.analyser)
// Chưa có nhạc (hoặc tắt tiếng) thì cột chạy sóng nhẹ ở chế độ chờ.
(function () {
  const cv = document.querySelector('.stage-bg .spectrum');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cv.getContext('2d');
  const HOLO = ['#ff8ad8', '#c9b6ff', '#7fe9ff', '#b8ffdf', '#ffd36b'];

  // ---------- kích thước ----------
  let W = 0, H = 0, N = 32;
  function resize() {
    const dpr = (window.Perf && Perf.dpr) || Math.min(window.devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.max(14, Math.min(window.Perf && Perf.lite ? 18 : 44, Math.round(W / 30))); // số cột mỗi bên
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------- nguồn âm thanh: analyser do music.js tạo (window.BGMusic) ----------
  const M = () => window.BGMusic;
  let freq = null, isLive = false;
  window.StageBeat = { beat: 0, bass: 0, live: false }; // stage-fx.js đọc để bắn pháo hoa theo nhịp
  // ---------- phân tích ----------
  let lvl = new Float32Array(64), peak = new Float32Array(64);
  let bass = 0, bassAvg = 0.2, beat = 0;
  const band = (i, n, bins) => {
    const top = bins * 0.62; // bỏ dải siêu cao gần như trống
    const lo = Math.floor(Math.pow(top, i / n));
    const hi = Math.max(lo + 1, Math.floor(Math.pow(top, (i + 1) / n)));
    return [lo + 1, hi + 1];
  };

  function analyse(t) {
    const m = M(), analyser = m && m.analyser;
    const live = !!(analyser && m.audible());
    isLive = live;
    if (live) {
      if (!freq || freq.length !== analyser.frequencyBinCount) freq = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freq);
      for (let i = 0; i < N; i++) {
        const [lo, hi] = band(i, N, freq.length);
        let s = 0; for (let k = lo; k < hi; k++) s += freq[k];
        const v = Math.min(1, Math.pow(s / (hi - lo) / 255, 1.5) * (0.8 + (i / N) * 0.7));
        lvl[i] += (v - lvl[i]) * (v > lvl[i] ? 0.6 : 0.14);
      }
      let b = 0; for (let k = 1; k < 7; k++) b += freq[k];
      bass = b / 6 / 255;
    } else {
      for (let i = 0; i < N; i++) {
        const v = 0.06 + 0.07 * (1 + Math.sin(t / 650 - i * 0.42)) / 2;
        lvl[i] += (v - lvl[i]) * 0.06;
      }
      bass += (0.1 - bass) * 0.05;
    }
    for (let i = 0; i < N; i++) peak[i] = Math.max(lvl[i], peak[i] - 0.006);
    bassAvg += (bass - bassAvg) * 0.03;
    const hit = live && bass > 0.45 && bass > bassAvg * 1.2 ? 1 : 0;
    beat = Math.max(hit, beat * 0.88);
  }

  // ---------- vẽ ----------
  const mixHex = (a, b, t) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [x, y] = [p(a), p(b)];
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
  };
  const colorAt = (t) => {
    const s = t * (HOLO.length - 1), i = Math.min(HOLO.length - 2, Math.floor(s));
    return mixHex(HOLO[i], HOLO[i + 1], s - i);
  };

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const maxH = H * 0.92, slot = W / (N * 2), bw = Math.max(3, slot * 0.58), r = Math.min(bw / 2, 5);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) {
      const h = Math.max(4, lvl[i] * maxH);
      const col = colorAt(i / (N - 1));
      const g = ctx.createLinearGradient(0, H, 0, H - h);
      g.addColorStop(0, col.replace('rgb', 'rgba').replace(')', ',.15)'));
      g.addColorStop(1, col.replace('rgb', 'rgba').replace(')', ',.9)'));
      ctx.fillStyle = g;
      const off = (i + 0.5) * slot;
      for (const x of [W / 2 - off, W / 2 + off]) {
        const x0 = x - bw / 2, y0 = H - h;
        ctx.beginPath();
        ctx.moveTo(x0, H); ctx.lineTo(x0, y0 + r);
        ctx.quadraticCurveTo(x0, y0, x0 + r, y0); ctx.lineTo(x0 + bw - r, y0);
        ctx.quadraticCurveTo(x0 + bw, y0, x0 + bw, y0 + r); ctx.lineTo(x0 + bw, H);
        ctx.fill();
        // vạch đỉnh rơi chậm
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        ctx.fillRect(x0, H - Math.max(8, peak[i] * maxH) - 6, bw, 2.5);
        ctx.fillStyle = g;
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // --beat chỉ đặt trên các khối dùng nó (không đặt ở <html>) và chỉ khi đổi đáng kể,
  // để trình duyệt không phải tính lại style cả trang mỗi khung hình (quan trọng trên điện thoại)
  const beatTargets = [document.querySelector('.stage-bg'), ...document.querySelectorAll('.stage-set, .lab-stage')].filter(Boolean);
  let lastBeat = -1, raf = 0;
  let lastDraw = 0, lastBeatSet = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const lite = window.Perf && Perf.lite;
    if (lite && t - lastDraw < 31) return; // chế độ nhẹ: 30 khung hình/giây
    lastDraw = t;
    analyse(t);
    draw();
    const b = Math.min(1, bass * 0.6 + beat * 0.5);
    window.StageBeat.beat = beat; window.StageBeat.bass = bass; window.StageBeat.live = isLive;
    // --beat làm trình duyệt tính lại style cả vùng sân khấu: chế độ nhẹ chỉ cập nhật ~12 lần/giây
    if (Math.abs(b - lastBeat) > (lite ? 0.06 : 0.02) && (!lite || t - lastBeatSet > 80)) {
      lastBeat = b; lastBeatSet = t;
      for (const el of beatTargets) el.style.setProperty('--beat', b.toFixed(2));
    }
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
})();
