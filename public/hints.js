// Dòng hướng dẫn cho từng phần tương tác. Mỗi dòng có data-hint="khoá" trong index.html (hoặc app.js)
// và chỉ biến mất khi khách thao tác lần đầu với đúng phần đó. Mỗi lần mở (hoặc tải lại) thiệp thì hướng dẫn hiện lại từ đầu.
(function () {
  const seen = {};
  const els = (k) => document.querySelectorAll(`[data-hint="${k}"]`);

  function done(k) {
    if (seen[k]) return;
    seen[k] = 1;
    els(k).forEach((h) => { h.classList.add('done'); setTimeout(() => h.classList.add('gone'), 450); });
  }
  // mascot-tap, mascot-turn: mascot3d.js / mascot-fx.js tự báo, vì cần phân biệt chạm với kéo
  window.Hints = { done, seen: (k) => !!seen[k] };

  const on = (type, map) => document.addEventListener(type, (e) => {
    if (!(e.target instanceof Element)) return;
    for (const [sel, k] of map) if (e.target.closest(sel)) done(k);
  }, true);
  on('pointerdown', [['.prism-box', 'prism'], ['.music', 'music']]);
  on('click', [['.tap', 'story'], ['.music', 'music'], ['#tabs button', 'tabs'], ['.opt', 'options'], ['#btn-random', 'random']]);

  // vé nghiêng theo chuột: rê chuột trên vé đủ một giây mới tính là đã thử
  const ticket = document.querySelector('.ticket');
  let timer = 0;
  if (ticket) {
    ticket.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') timer = setTimeout(() => done('ticket'), 1200); });
    ticket.addEventListener('pointerleave', () => clearTimeout(timer));
  }
})();
