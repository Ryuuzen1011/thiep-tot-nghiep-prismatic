# Lưu đăng ký vào Google Sheet (dùng với GitHub Pages)

GitHub Pages chỉ phục vụ file tĩnh, không chạy được thư mục `api/`. Thay vào đó, đăng ký của khách được gửi tới một
Google Apps Script gắn với Google Sheet của bạn. Miễn phí, chỉ cần tài khoản Google, xem danh sách ngay trong Sheet.

## Cài đặt (khoảng 5 phút)
1. Vào [sheets.new](https://sheets.new) tạo một Google Sheet mới, đặt tên ví dụ "Khách dự lễ tốt nghiệp".
2. Trong Sheet: **Tiện ích mở rộng → Apps Script** (Extensions → Apps Script).
3. Xoá code mẫu, dán toàn bộ nội dung file `Code.gs` ở thư mục này, bấm **Lưu** (biểu tượng đĩa).
4. Đặt mật khẩu cho trang `/admin`: **Cài đặt dự án** (bánh răng ⚙) → **Thuộc tính tập lệnh** (Script properties)
   → **Thêm thuộc tính**: tên `ADMIN_KEY`, giá trị là mật khẩu bạn muốn → Lưu.
   Mật khẩu chỉ nằm trong Apps Script, không nằm trong repo public.
5. **Triển khai → Tùy chọn triển khai mới** (Deploy → New deployment):
   - Loại: **Ứng dụng web** (Web app)
   - Thực thi với tư cách: **Tôi** (Me)
   - Người có quyền truy cập: **Bất kỳ ai** (Anyone)
   - Bấm **Triển khai**, cấp quyền cho tài khoản của bạn. Google sẽ báo "ứng dụng chưa được xác minh" vì đây là
     script của chính bạn: chọn **Nâng cao → Đi tới … (không an toàn)** → **Cho phép**.
6. Copy **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`) và dán vào `rsvpEndpoint`
   trong `public/config.js`, rồi commit + push. GitHub Pages tự cập nhật sau 1–2 phút.

Kiểm tra nhanh: mở URL đó kèm `?action=stats` trên trình duyệt, phải thấy `{"confirmed":0,"people":0}`.

## Khi sửa Code.gs sau này
**Triển khai → Quản lý các bản triển khai → ✏️ Sửa → Phiên bản: Mới → Triển khai**. Làm vậy URL giữ nguyên,
không phải sửa lại `config.js`.

## Dữ liệu
- Mỗi khách là một dòng trong tab `RSVP`: id, tên, SĐT, trạng thái, số người, lời nhắn, nhân vật, thời gian.
- Khách sửa lại xác nhận thì dòng cũ được cập nhật (theo id lưu trong trình duyệt của khách), không tạo dòng mới.
- Nội dung khách nhập được lưu dạng chữ thuần, không bị Sheets hiểu thành công thức.
