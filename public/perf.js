// Chạy sớm trong <head>: bật "chế độ nhẹ" (class lite trên <html>) cho điện thoại / máy yếu,
// và THEO DÕI LIÊN TỤC: cứ mỗi ~3 giây đo một lần, hai lần liền (đang đầy đủ: ba lần) bị chậm thì hạ một mức (không tự nâng lại, để không nhấp nháy):
//   0 đầy đủ, 60 hình/giây  ->  1 nhẹ, 60 hình/giây  ->  2 nhẹ, 30 hình/giây  ->  3 thấp nhất (class low)
// Perf.gap = khoảng cách tối thiểu (ms) giữa hai lần vẽ, dùng chung cho 3D, phổ nhạc, pháo hoa, pha lê.
// Perf.drops = số mức đã hạ vì đo thấy giật (0 = máy vẫn mượt): độ nét của Mochi và số cột phổ nhạc chỉ giảm theo số này,
// nên máy nào chạy mượt cũng thấy đẹp như nhau, kể cả điện thoại hay cửa sổ hẹp.
// gap 12: màn 60 Hz vẽ mọi khung; màn 120/144 Hz vẽ cách khung (60/72 hình/giây) nên vẫn đều mà không tốn gấp đôi.
(function () {
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const weak = coarse || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const Perf = window.Perf = {};
  let start = -1;
  function setLevel(level) {
    if (start < 0) start = level;
    Object.assign(Perf, { level, drops: level - start, lite: level >= 1, low: level >= 3, fps: level >= 2 ? 30 : 60, gap: level >= 2 ? 31 : 12,
      dpr: level >= 1 ? 1 : Math.min(devicePixelRatio || 1, 1.5) });
    root.classList.toggle('lite', Perf.lite); root.classList.toggle('low', Perf.low);
    dispatchEvent(new Event('perfchange'));
  }
  // cho phép ép chế độ khi test: ?fx=full hoặc ?fx=lite
  const force = new URLSearchParams(location.search).get('fx');
  setLevel(force === 'full' ? 0 : force === 'lite' || weak ? 1 : 0);
  if (force === 'full' || force === 'lite') return;

  let n = 0, slow = 0, last = 0, t0 = 0, bad = 0;
  const reset = () => { n = slow = 0; t0 = 0; last = 0; };
  function sample(t) {
    if (Perf.level >= 3) return;                 // đã ở mức thấp nhất thì thôi đo
    requestAnimationFrame(sample);
    if (document.hidden || (last && t - last > 400)) return reset(); // tab ẩn / vừa quay lại / đang tải: bỏ qua
    if (!t0) t0 = t;
    if (last) { n++; if (t - last > (Perf.level >= 2 ? 42 : 25)) slow++; }
    last = t;
    if (t - t0 >= 3000) {
      bad = n > 20 && slow / n > 0.3 ? bad + 1 : 0;
      if (bad >= (Perf.level ? 2 : 3)) { bad = 0; setLevel(Perf.level + 1); }
      reset();
    }
  }
  // 4 giây đầu trình duyệt còn dựng 3D và tải nhạc nên hay khựng: chưa đo, kẻo máy mạnh cũng bị hạ oan
  addEventListener('load', () => setTimeout(() => requestAnimationFrame(sample), 4000));
  // đổi màn hình (vé mời, hậu trường…) thì đo lại từ đầu để không tính khung hình lúc chuyển cảnh
  addEventListener('click', reset, true);
})();
