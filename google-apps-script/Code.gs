/**
 * Backend lưu đăng ký dự lễ vào Google Sheet, dùng khi web chạy trên GitHub Pages.
 * Cài đặt: xem README.md cùng thư mục.
 *
 *   GET  <url>?action=stats              -> { confirmed, people }
 *   POST <url> {action:'rsvp', ...}      -> { ok, id }   (tạo mới hoặc cập nhật theo id)
 *   POST <url> {action:'list', key}      -> { rows }     (cần ADMIN_KEY trong Script Properties)
 *
 * Body gửi dạng text/plain chứa JSON (Apps Script không hỗ trợ preflight CORS).
 */
const SHEET_NAME = 'RSVP';
const HEADERS = ['id', 'name', 'phone', 'attending', 'guests', 'message', 'character', 'created_at', 'updated_at'];
const CHAR_KEYS = ['color', 'hat', 'face', 'outfit', 'aura', 'item'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ROWS = 3000; // chặn spam làm đầy sheet

function doGet() {
  try {
    return json_(getStats_());
  } catch (err) {
    console.error(err);
    return json_({ error: 'Lỗi máy chủ' });
  }
}

function doPost(e) {
  let body;
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > 20000) return json_({ error: 'Dữ liệu quá lớn' });
    body = JSON.parse(raw);
  } catch (err) {
    return json_({ error: 'Dữ liệu không hợp lệ' });
  }
  try {
    if (body.action === 'list') return json_(list_(body.key));
    return json_(saveRsvp_(body));
  } catch (err) {
    console.error(err);
    return json_({ error: 'Lỗi máy chủ, thử lại sau nhé' });
  }
}

// ---------- xử lý ----------
function saveRsvp_(body) {
  const name = clean_(body.name, 80);
  const attending = ['yes', 'no', 'maybe'].indexOf(body.attending) >= 0 ? body.attending : null;
  const guests = Math.min(Math.max(parseInt(body.guests, 10) || 1, 1), 10);
  if (!name) return { error: 'Vui lòng nhập tên' };
  if (!attending) return { error: 'Vui lòng chọn có tham dự hay không' };

  const id = typeof body.id === 'string' && UUID_RE.test(body.id) ? body.id : Utilities.getUuid();
  const now = new Date();
  const values = {
    id: id,
    name: name,
    phone: clean_(body.phone, 20),
    attending: attending,
    guests: attending === 'no' ? 0 : guests,
    message: clean_(body.message, 500),
    character: JSON.stringify(cleanCharacter_(body.character)),
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const data = sh.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) if (data[i][0] === id) { rowIndex = i; break; }
    if (rowIndex < 0 && data.length > MAX_ROWS) return { error: 'Danh sách đã đầy, bạn liên hệ trực tiếp giúp mình nhé' };

    const created = rowIndex >= 0 ? data[rowIndex][7] : now;
    const row = HEADERS.map(function (h) {
      if (h === 'created_at') return created;
      if (h === 'updated_at') return now;
      return asCell_(values[h]);
    });
    const target = rowIndex >= 0 ? rowIndex + 1 : sh.getLastRow() + 1;
    sh.getRange(target, 1, 1, HEADERS.length).setValues([row]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, id: id };
}

function list_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!expected || typeof key !== 'string' || key !== expected) return { error: 'Sai mật khẩu' };
  const data = sheet_().getDataRange().getValues();
  const rows = data.slice(1).filter(function (r) { return r[0]; }).map(function (r) {
    const o = {};
    HEADERS.forEach(function (h, i) { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    try { o.character = JSON.parse(o.character || '{}'); } catch (err) { o.character = {}; }
    o.guests = Number(o.guests) || 0;
    o.phone = String(o.phone || '');
    return o;
  });
  rows.sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
  return { rows: rows };
}

function getStats_() {
  const data = sheet_().getDataRange().getValues().slice(1);
  let confirmed = 0, people = 0;
  data.forEach(function (r) {
    if (r[3] === 'yes') { confirmed++; people += Number(r[4]) || 0; }
  });
  return { confirmed: confirmed, people: people };
}

// ---------- tiện ích ----------
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(str, max) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function cleanCharacter_(c) {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  CHAR_KEYS.forEach(function (k) {
    if (typeof c[k] === 'string' && /^[a-z0-9-]{1,24}$/i.test(c[k])) out[k] = c[k];
  });
  return out;
}

// Ghi chuỗi dưới dạng văn bản thuần: tránh công thức (=, +, -, @) do khách nhập
// và giữ số 0 đầu của số điện thoại. Dấu ' không nằm trong giá trị đọc ra.
function asCell_(v) {
  return typeof v === 'string' && v !== '' ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
