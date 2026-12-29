// Chạy sớm trong <head>: bật "chế độ nhẹ" (class lite trên <html>) cho điện thoại / máy yếu,
// và THEO DÕI LIÊN TỤC: cứ mỗi ~4 giây, nếu nhiều khung hình bị chậm (> 40ms) thì tự hạ mức hiệu ứng
// đầy đủ -> lite -> low (không bao giờ tự nâng lại, để không nhấp nháy qua lại).
// style.css và các file canvas / 3D đọc window.Perf để giảm hiệu ứng nặng.
(function () {
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const lite = coarse || innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const Perf = window.Perf = { lite, low: false, fps: lite ? 30 : 60, dpr: lite ? 1 : Math.min(devicePixelRatio || 1, 1.5) };
  const toLite = () => { root.classList.add('lite'); Object.assign(Perf, { lite: true, fps: 30, dpr: 1 }); dispatchEvent(new Event('perfchange')); };
  const toLow = () => { root.classList.add('lite', 'low'); Object.assign(Perf, { lite: true, low: true, fps: 30, dpr: 1 }); dispatchEvent(new Event('perfchange')); };
  if (lite) root.classList.add('lite');

  // cho phép ép chế độ khi test: ?fx=full hoặc ?fx=lite
  const force = new URLSearchParams(location.search).get('fx');
  if (force === 'full') { root.classList.remove('lite'); Object.assign(Perf, { lite: false, fps: 60, dpr: Math.min(devicePixelRatio || 1, 1.5) }); return; }
  if (force === 'lite') { toLite(); return; }

  let n = 0, slow = 0, last = 0, t0 = 0;
  function sample(t) {
    if (document.hidden) { last = 0; return requestAnimationFrame(sample); } // tab ẩn: bỏ qua
    if (!t0) t0 = t;
    if (last) { n++; if (t - last > 40) slow++; }
    last = t;
    if (t - t0 >= 4000) {
      if (n > 20 && slow / n > 0.2) { if (!Perf.lite) toLite(); else if (!Perf.low) toLow(); }
      n = slow = 0; t0 = t;
    }
    if (!Perf.low) requestAnimationFrame(sample); // đã ở mức thấp nhất thì thôi đo
  }
  addEventListener('load', () => requestAnimationFrame(sample));
  // đổi màn hình (vé mời, hậu trường…) thì đo lại từ đầu để không tính khung hình lúc chuyển cảnh
  addEventListener('click', () => { n = slow = 0; t0 = 0; last = 0; }, true);
})();
