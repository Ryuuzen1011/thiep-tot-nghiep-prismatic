// Spectrum nhạc ở đáy sân khấu: các cột hologram đối xứng mọc lên sau hàng khán giả, nhảy theo bài nhạc nền đang phát.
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
  let W = 0, H = 0, N = 32, fade = null;
  function resize() {
    const dpr = 1; // cột phổ mờ ở nền: độ phân giải 1x là đủ, nhẹ hơn nhiều
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fade = ctx.createLinearGradient(0, 0, 0, H); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.45, '#000');
    N = Math.max(14, Math.min(window.Perf && Perf.drops > 1 ? 18 : 44, Math.round(W / 30))); // số cột mỗi bên
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('perfchange', resize);

  // ---------- nguồn âm thanh: analyser do music.js tạo (window.BGMusic) ----------
  const M = () => window.BGMusic;
  let freq = null, isLive = false;
  // stage-fx.js, mascot đọc: kick = xung mỗi nhịp trống (1 → 0), bass/mid/high = mức âm từng dải (0 → 1)
  window.StageBeat = { beat: 0, bass: 0, kick: 0, mid: 0, high: 0, live: false }; // stage-fx.js đọc để bắn pháo hoa theo nhịp
  // ---------- phân tích ----------
  let lvl = new Float32Array(64), peak = new Float32Array(64);
  let bass = 0, bassAvg = 0.2, beat = 0, kick = 0, mid = 0, high = 0, lastKick = 0, lastT = 0;
  let prevBass = 0, midRaw = 0, highRaw = 0, midAvg = 0.5, highAvg = 0.5, bassN = 0, kicks = 0;
  const norm = (v, avg, gain) => Math.max(0, Math.min(1, 0.45 + (v - avg) * gain)); // so với mức trung bình của bài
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
      const avg = (lo, hi) => { let s = 0; for (let k = lo; k < hi; k++) s += freq[k]; return s / (hi - lo) / 255; };
      midRaw = avg(12, 60); highRaw = avg(80, 220);
      midAvg += (midRaw - midAvg) * 0.01; highAvg += (highRaw - highAvg) * 0.01;
      mid += (norm(midRaw, midAvg, 5) - mid) * 0.4;
      high += (norm(highRaw, highAvg, 7) - high) * 0.4;
    } else {
      for (let i = 0; i < N; i++) {
        const v = 0.06 + 0.07 * (1 + Math.sin(t / 650 - i * 0.42)) / 2;
        lvl[i] += (v - lvl[i]) * 0.06;
      }
      bass += (0.1 - bass) * 0.05; mid *= 0.9; high *= 0.9;
    }
    for (let i = 0; i < N; i++) peak[i] = Math.max(lvl[i], peak[i] - 0.006);
    bassAvg += (bass - bassAvg) * 0.03;
    const hit = live && bass > 0.45 && bass > bassAvg * 1.2 ? 1 : 0;
    beat = Math.max(hit, beat * 0.88);
    bassN += ((live ? norm(bass, bassAvg, 4) : 0) - bassN) * 0.4;
  }

  // ---------- bắt nhịp trống (chạy mỗi khung hình, kể cả khi chế độ nhẹ chỉ vẽ 30 hình/giây) ----------
  // Dùng analyser riêng không làm mượt (music.js: beatAnalyser), đo năng lượng dải 40–150 Hz (tiếng trống kick).
  // Nhịp = năng lượng tăng vọt so với khung trước (spectral flux) vượt ngưỡng tự điều chỉnh theo ~0,8s gần nhất.
  // Hiệu ứng được lùi lại đúng bằng độ trễ âm thanh ra loa, để mắt thấy cùng lúc tai nghe.
  let bf = null, prevSub = 0, subAvg = 0.3, sub = 0, subEnv = 0;
  const fluxHist = new Float32Array(48); let fh = 0;
  const pending = [];
  let spkKick = 0; // nhịp riêng cho loa: bắt mọi nhịp trống, mạnh như bản cũ
  // ---------- bản đồ nhịp dựng sẵn (assets/music/*.beats.json, tạo bằng tools/beatmap.html) ----------
  // Có bản đồ: nhịp lấy theo vị trí phát của bài (audio.currentTime) nên khớp tuyệt đối, kể cả khi tua / lặp lại.
  let map = null, bi = 0, lastPos = -1, ctLast = -1, ctAt = 0;
  // Mỗi bài một bản đồ; đổi bài (sự kiện 'bgmtrack' từ music.js) thì nạp bản đồ của bài đó, bài không có bản đồ thì tự nghe nhịp.
  let mapUrl = '';
  function loadMap() {
    const url = (window.BGMusic && BGMusic.track && BGMusic.track.beats) || '';
    map = null; bi = 0; lastPos = -1; ctLast = -1; mapUrl = url;
    if (!url) return;
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.beats || url !== mapUrl) return;
    const env = new Uint8Array(j.env.length / 2);
    for (let i = 0; i < env.length; i++) env[i] = +j.env.substr(i * 2, 2);
    map = { beats: j.beats, strength: j.strength, env, rate: j.envRate || 50 };
    }).catch(() => {});
  }
  loadMap();
  addEventListener('bgmtrack', loadMap);
  // vị trí đang nghe thấy (giây): currentTime nội suy giữa các lần cập nhật, trừ độ trễ ra loa
  function heardPos(audio, lat) {
    const now = performance.now(), ct = audio.currentTime;
    if (ct !== ctLast) { ctLast = ct; ctAt = now; }
    return ctLast + (audio.paused ? 0 : (now - ctAt) / 1000 * (audio.playbackRate || 1)) - lat;
  }
  function fromMap(t, m) {
    const audio = m.audio, pos = heardPos(audio, Math.min(0.15, m.latency || 0));
    if (pos < lastPos - 0.25 || pos > lastPos + 1) { // tua / lặp lại bài: tìm lại vị trí nhịp
      let lo = 0, hi = map.beats.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (map.beats[mid] < pos) lo = mid + 1; else hi = mid; } bi = lo;
    }
    lastPos = pos;
    while (bi < map.beats.length && map.beats[bi] <= pos) {
      const st = map.strength[bi] ?? 1;
      // chỉ nhịp trống đủ mạnh mới bật hiệu ứng (bỏ nhịp phụ), cường độ 0,5–0,85
      if (pos - map.beats[bi] < 0.12 && st > 0.08) spkKick = Math.max(spkKick, 0.62 + 0.38 * st); // loa: mọi nhịp
      if (pos - map.beats[bi] < 0.12 && st > 0.35) { kick = Math.max(kick, 0.5 + 0.35 * st); lastKick = t; kicks++; }
      bi++;
    }
    const e = map.env[Math.max(0, Math.floor(pos * map.rate))] / 99 || 0;
    const target = Math.max(0, Math.min(1, (e - 0.25) / 0.65));
    subEnv = target > subEnv ? target : Math.max(target, subEnv - 0.0001);
  }

  function detectBeat(t) {
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t;
    kick *= Math.exp(-dt * 7);
    spkKick *= Math.exp(-dt * 6);
    subEnv = Math.max(0, subEnv - dt * 4.5);
    const m = M(), an = m && m.beatAnalyser, live = !!(an && m.audible());
    if (map && m && m.audio && m.audible()) { fromMap(t, m); return; }
    if (live) {
      if (!bf || bf.length !== an.frequencyBinCount) bf = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(bf);
      const hz = an.context.sampleRate / an.fftSize;
      const lo = Math.max(1, Math.round(40 / hz)), hi = Math.max(lo + 1, Math.round(150 / hz));
      let s = 0; for (let k = lo; k <= hi; k++) s += bf[k];
      sub = s / (hi - lo + 1) / 255;
      subAvg += (sub - subAvg) * 0.01;
      const flux = Math.max(0, sub - prevSub); prevSub = sub;
      let mean = 0; for (const v of fluxHist) mean += v; mean /= fluxHist.length;
      let sd = 0; for (const v of fluxHist) sd += (v - mean) * (v - mean); sd = Math.sqrt(sd / fluxHist.length);
      fluxHist[fh++ % fluxHist.length] = flux;
      const lat = Math.min(0.15, m.latency || 0) * 1000;
      // ngưỡng cao + nghỉ ≥ 300ms: chỉ bắt tiếng trống chính, bỏ qua tiếng phụ xen giữa
      if (flux > mean + 1.8 * sd + 0.015 && sub > subAvg && t - lastKick > 260) {
        lastKick = t; kicks++;
        pending.push(t + lat);
      }
      // độ "nén" màng loa: theo năng lượng sub-bass, so với mức trung bình của bài
      const target = Math.max(0, Math.min(1, (sub - subAvg * 0.85) * 3.2));
      if (target > subEnv) pending.length ? (subEnv = Math.max(subEnv, target * 0.6)) : (subEnv = target);
    } else { prevSub = 0; }
    while (pending.length && pending[0] <= t) { pending.shift(); kick = 1; spkKick = 1; subEnv = Math.max(subEnv, 0.9); }
  }

  // màng loa: đặt trực tiếp transform mỗi khung hình (chỉ vài phần tử nhỏ, không tính lại style cả trang)
  const speakers = [...document.querySelectorAll('.speaker')].map((el) => ({ el, cones: [...el.querySelectorAll('i')] }));
  let spkLast = -1;
  function driveSpeakers() {
    if (!speakers.length || !speakers[0].el.offsetParent) return;
    const v = Math.min(1, subEnv * 0.45 + spkKick * 0.8);
    if (Math.abs(v - spkLast) < 0.01) return; spkLast = v;
    for (const s of speakers) {
      s.el.style.setProperty('--spk', v.toFixed(3));
      s.cones.forEach((c, i) => { c.style.transform = `scale(${(1 + v * (i ? 0.16 : 0.24)).toFixed(3)})`; });
    }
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
    // mờ dần lên trên (thay cho mask CSS, nhẹ hơn nhiều)
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  // --beat chỉ đặt trên các khối dùng nó (không đặt ở <html>) và chỉ khi đổi đáng kể,
  // để trình duyệt không phải tính lại style cả trang mỗi khung hình (quan trọng trên điện thoại)
  const beatTargets = [document.querySelector('.stage-bg'), ...document.querySelectorAll('.stage-set, .lab-stage, .slide, .countdown, .card, .music')].filter(Boolean);
  const vars = { beat: -1, kick: -1, bass: -1, mid: -1, high: -1 };
  let lastBeat = -1, raf = 0;
  let lastDraw = 0, lastBeatSet = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    detectBeat(t);
    driveSpeakers();
    window.StageBeat.kick = kick;
    const lite = window.Perf && Perf.lite;
    if (lastDraw && t - lastDraw < (window.Perf ? Perf.gap : 12)) return; // nhịp vẽ chung, xem perf.js
    // các hệ số làm mượt trong analyse() tính cho 60 khung/giây: lúc vẽ 30 khung thì chạy hai bước
    const steps = lastDraw && t - lastDraw > 28 ? 2 : 1;
    lastDraw = t;
    for (let i = 0; i < steps; i++) analyse(t);
    draw();
    const b = Math.min(1, bass * 0.6 + beat * 0.5);
    Object.assign(window.StageBeat, { beat, bass: bassN, kick, mid, high, live: isLive, kicks });
    // --beat làm trình duyệt tính lại style cả vùng sân khấu: chế độ nhẹ chỉ cập nhật ~12 lần/giây
    // biến nhịp làm trình duyệt tính lại style vùng sân khấu: cập nhật ~20 lần/giây (điện thoại ~11), chỉ trên khối đang hiện
    if (t - lastBeatSet > (lite ? 90 : 50)) {
      lastBeatSet = t;
      const next = { beat: b, kick, bass: bassN, mid, high };
      for (const k in next) {
        if (Math.abs(next[k] - vars[k]) < (lite ? 0.06 : 0.04)) continue;
        vars[k] = next[k];
        for (const el of beatTargets) if (el.offsetParent !== null || el.classList.contains('stage-bg')) el.style.setProperty('--' + k, next[k].toFixed(2));
      }
    }
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
})();
