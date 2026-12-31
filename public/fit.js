// Tự cân tỉ lệ theo màn hình: đo nội dung thật rồi phóng / thu cho vừa, nên không cần biết trước khách dùng máy gì.
//   Màn mở đầu + setlist: phải nằm gọn trong một màn hình, không cuộn.
//   Vé, hậu trường, check-in, thẻ pass: được cuộn; chỉ phóng to trên tablet cho dễ nhìn.
// Máy tính (dùng chuột) giữ nguyên cỡ gốc, chỉ thu lại khi cửa sổ hẹp hoặc thấp như điện thoại.
// Bố cục riêng cho điện thoại cầm ngang nằm ở cuối style.css (cùng điều kiện với biến `land`).
(function () {
  const $ = (s) => document.querySelector(s);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const land = matchMedia('(orientation: landscape) and (max-height: 540px)');
  const MAX = 1.45, MIN = 0.55;                       // phóng / thu tối đa
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // cỡ chữ nên có so với màn thiết kế gốc (rộng 720, cao 900)
  const grow = () => coarse ? clamp(Math.min(innerWidth / 720, innerHeight / 900), 1, MAX) : 1;

  // Safari / Chrome đời cũ trả kích thước CHƯA nhân tỉ lệ phóng: thử một lần cho biết để tự nhân
  const probe = document.body.appendChild(document.createElement('div'));
  probe.style.cssText = 'position:absolute;visibility:hidden;width:10px;height:10px;zoom:2';
  const raw = probe.getBoundingClientRect().height < 15; probe.remove();

  function apply(el, z) {
    const v = Math.abs(z - 1) < 0.015 ? '' : z.toFixed(3);
    if (el.style.zoom !== v) el.style.zoom = v;
    window.FitZoom = v ? +v : 1;                      // mascot3d.js dùng khi trình duyệt chưa có currentCSSZoom
  }
  // phóng `el` tới mức lớn nhất mà vẫn lọt trong khung w x h
  function fitBox(el, w, h) {
    let z = grow();
    if (!coarse && innerWidth > 700 && innerHeight > 700) return apply(el, 1);
    for (let i = 0; i < 4; i++) {                     // chữ xuống dòng khác đi sau khi phóng, nên đo lại vài lần
      apply(el, z);
      const b = el.getBoundingClientRect(), t = getComputedStyle(el).transform;
      const q = raw ? +el.style.zoom || 1 : 1;
      const s = t && t !== 'none' ? Math.abs(new DOMMatrix(t).a) || 1 : 1;     // đang chạy hiệu ứng vào màn: bỏ phần co của hiệu ứng
      const k = Math.min(1, h / (b.height * q / s), w / (b.width * q / s));
      if (k > 0.9995) break;
      z = Math.max(MIN, z * k * 0.995);
    }
  }

  let raf = 0, lastW = 0, lastId = '';
  function fit() {
    raf = 0;
    const scr = $('.screen.active'); if (!scr) return;
    const W = innerWidth, H = innerHeight, id = scr.id;
    if (W !== lastW) document.documentElement.style.setProperty('--ui', grow().toFixed(3));
    if (id === 's-intro') {
      scr.classList.add('measuring'); fitBox(scr, W + 1, H); scr.classList.remove('measuring');
    } else if (id === 's-story') {
      const cs = getComputedStyle(scr);
      fitBox($('#slide'), W - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
    } else if (W !== lastW || id !== lastId) {        // màn cuộn được: thanh địa chỉ co giãn hay bàn phím hiện lên thì không đổi cỡ
      apply(scr, grow());
    }
    lastW = W; lastId = id;
    dispatchEvent(new Event('fitchange'));            // Mochi 3D vẽ lại theo cỡ mới cho nét
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(fit); };
  // đổi màn / đổi slide: cân ngay trước khi trình duyệt vẽ, không bị nhảy cỡ
  new MutationObserver(fit).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  new MutationObserver(fit).observe($('#slide'), { childList: true });
  addEventListener('resize', queue);
  addEventListener('orientationchange', queue);
  land.addEventListener('change', queue);
  addEventListener('charview-ready', queue);
  if (document.fonts) document.fonts.ready.then(queue);
  fit();

  // ---------- nút nổi (nhạc, quay lại) tránh che nội dung trên màn nhỏ: cuộn xuống thì ẩn, cuộn lên hoặc về đầu trang thì hiện ----------
  const root = document.documentElement;
  let y0 = 0;
  const show = () => root.classList.remove('sc-down');
  addEventListener('scroll', () => {
    const y = Math.max(0, Math.min(scrollY, document.scrollingElement.scrollHeight - innerHeight));   // bỏ phần nảy ở hai đầu trang của iPhone
    if (y < 40) show();
    else if (Math.abs(y - y0) > 6) root.classList.toggle('sc-down', y > y0);           // (màn nhỏ mới dùng class này, xem style.css)
    if (Math.abs(y - y0) > 6 || y < 40) y0 = y;
  }, { passive: true });
  document.addEventListener('focusin', show);
})();
