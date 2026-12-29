// Chạy sớm trong <head>: bật "chế độ nhẹ" (class lite trên <html>) cho điện thoại / máy yếu,
// và tự bật thêm khi đo thấy trang bị giật (nhiều khung hình > 40ms trong vài giây đầu).
// style.css và các file canvas đọc window.Perf để giảm hiệu ứng nặng.
(function () {
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const lite = coarse || innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const Perf = window.Perf = { lite, low: false, fps: lite ? 30 : 60, dpr: lite ? 1 : Math.min(devicePixelRatio || 1, 1.5) };
  if (lite) root.classList.add('lite');

  // cho phép ép chế độ khi test: ?fx=full hoặc ?fx=lite
  const force = new URLSearchParams(location.search).get('fx');
  if (force === 'full') { root.classList.remove('lite'); Object.assign(Perf, { lite: false, fps: 60, dpr: Math.min(devicePixelRatio || 1, 1.5) }); return; }
  if (force === 'lite') { root.classList.add('lite'); Object.assign(Perf, { lite: true, fps: 30, dpr: 1 }); }

  let n = 0, slow = 0, last = 0, t0 = 0;
  function sample(t) {
    if (!t0) t0 = t;
    if (last && !document.hidden) { n++; if (t - last > 40) slow++; }
    last = t;
    if (t - t0 < 5000) return requestAnimationFrame(sample);
    if (n > 20 && slow / n > 0.2) {
      root.classList.add('lite', 'low');
      Object.assign(Perf, { lite: true, low: true, fps: 30, dpr: 1 });
    }
  }
  addEventListener('load', () => requestAnimationFrame(sample));
})();
