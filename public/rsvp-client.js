// Gọi nơi lưu đăng ký. Hai chế độ, chọn bằng INVITE.rsvpEndpoint trong config.js:
//  - để trống: API đi kèm repo (api/rsvp, api/rsvps) khi chạy `npm run dev` hoặc deploy Vercel
//  - URL Google Apps Script: dùng khi web chạy trên GitHub Pages (không có server)
(function () {
  const EP = String((window.INVITE && window.INVITE.rsvpEndpoint) || '').trim();
  const NOT_SETUP = 'Thiệp chưa được kết nối nơi lưu đăng ký. Bạn báo giúp mình nhé!';
  const OFFLINE = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.';

  async function call(doFetch) {
    let res;
    try { res = await doFetch(); } catch { throw new Error(OFFLINE); }
    const data = await res.json().catch(() => null);
    if (!EP && (res.status === 404 || res.status === 405)) throw new Error(NOT_SETUP); // vd. GitHub Pages chưa có endpoint
    if (!res.ok || !data || data.error) throw new Error((data && data.error) || 'Gửi không thành công, thử lại nhé.');
    return data;
  }

  // Apps Script không xử lý preflight CORS, nên gửi JSON dưới dạng text/plain (request "đơn giản").
  const post = (body) => fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });

  window.RsvpApi = {
    endpoint: EP,
    stats: () => call(() => (EP ? fetch(`${EP}${EP.includes('?') ? '&' : '?'}action=stats`) : fetch('api/rsvp'))),
    save: (payload) => call(() => (EP ? post({ action: 'rsvp', ...payload })
      : fetch('api/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }))),
    list: (key) => call(() => (EP ? post({ action: 'list', key }) : fetch('api/rsvps', { headers: { 'x-admin-key': key } }))),
  };
})();
