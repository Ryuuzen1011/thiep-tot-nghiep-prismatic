// POST /api/rsvp  -> tạo hoặc cập nhật đăng ký
// GET  /api/rsvp  -> số người đã xác nhận (công khai)
import { randomUUID } from 'node:crypto';
import { upsertRsvp, getStats } from '../lib/store.js';
import { send, readJson } from '../lib/http.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHAR_KEYS = ['color', 'hat', 'face', 'outfit', 'aura', 'item'];

function clean(str, max) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function cleanCharacter(c) {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  for (const k of CHAR_KEYS) {
    if (typeof c[k] === 'string' && /^[a-z0-9-]{1,24}$/i.test(c[k])) out[k] = c[k];
  }
  return out;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      return send(res, 200, await getStats());
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return send(res, 405, { error: 'Method not allowed' });
    }

    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: 'Dữ liệu không hợp lệ' });
    }

    const name = clean(body.name, 80);
    const attending = ['yes', 'no', 'maybe'].includes(body.attending) ? body.attending : null;
    const guests = Math.min(Math.max(parseInt(body.guests, 10) || 1, 1), 10);

    if (!name) return send(res, 400, { error: 'Vui lòng nhập tên' });
    if (!attending) return send(res, 400, { error: 'Vui lòng chọn có tham dự hay không' });

    const record = {
      id: typeof body.id === 'string' && UUID_RE.test(body.id) ? body.id : randomUUID(),
      name,
      phone: clean(body.phone, 20),
      attending,
      guests: attending === 'no' ? 0 : guests,
      message: clean(body.message, 500),
      character: cleanCharacter(body.character),
    };

    const saved = await upsertRsvp(record);
    return send(res, 200, { ok: true, id: saved.id });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'Lỗi máy chủ, thử lại sau nhé' });
  }
}
