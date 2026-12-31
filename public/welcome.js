// Màn chào "dùng tai nghe, xem trên máy tính": chờ khách chạm / bấm phím rồi mới mờ dần vào trang chính.
// Chạm ở đây cũng là thao tác đầu tiên của khách, nên nhạc nền bật được luôn từ trang đầu (music.js).
(function () {
  const FADE = 900;
  const el = document.getElementById('welcome');
  const app = document.getElementById('app');
  if (!el) return;
  if (app) app.inert = true;              // phím Tab không lọt xuống trang phía sau
  let left = false;
  function leave() {
    if (left) return;
    left = true;
    if (app) app.inert = false;
    el.classList.add('out');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => el.remove(), FADE + 100);
  }
  function onKey(e) { if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key !== 'Tab') leave(); }
  el.addEventListener('click', leave);
  document.addEventListener('keydown', onKey);
})();
