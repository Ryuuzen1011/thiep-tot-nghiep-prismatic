// GET /api/rsvps  (header x-admin-key) -> toàn bộ danh sách khách
import { listRsvps } from '../lib/store.js';
import { send, isAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(res, 405, { error: 'Method not allowed' });
  }
  if (!isAdmin(req)) return send(res, 401, { error: 'Sai mật khẩu' });
  try {
    return send(res, 200, { rows: await listRsvps() });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'Lỗi máy chủ' });
  }
}
