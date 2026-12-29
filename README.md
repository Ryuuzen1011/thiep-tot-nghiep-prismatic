# Prismatic Grad Tour 🎤

Thiệp mời lễ tốt nghiệp theo phong cách concert, lấy cảm hứng từ TFT Set 19 "Prismatic Tour": khách mở "vé VIP", xem setlist (các stat của bạn) để mở khoá trait, vào hậu trường chọn outfit cho nhân vật, check-in tham dự và nhận "Backstage Pass". Có nhạc nền Stars Converge và backend lưu đăng ký.

Bản này tách ra từ repo [thiep-tot-nghiep-checkpoint](https://github.com/Ryuuzen1011/thiep-tot-nghiep-checkpoint). Hai bản dùng cùng cấu trúc code và API, chỉ khác giao diện.

## Sửa nội dung
Mọi thông tin (tên, trường, giờ, địa điểm, các stat, nhạc nền) nằm trong `public/config.js`.

## Chạy local
```
npm install
copy .env.example .env   # đặt ADMIN_KEY
npm run dev              # http://localhost:3000
```
Khi không có `DATABASE_URL`, dữ liệu lưu vào `data/rsvps.json`. Muốn chạy song song với bản Checkpoint thì đổi cổng: `$env:PORT=3001; npm run dev`.

## Trang quản lý
`/admin`, nhập `ADMIN_KEY` để xem danh sách khách và tải CSV.

## Deploy lên Vercel
1. Import repo này vào Vercel như một project riêng (không cần chỉnh build settings).
2. Tạo database Postgres miễn phí (Neon: Vercel → Storage → Neon, hoặc neon.tech). Bảng `rsvps` sẽ tự tạo ở request đầu tiên.
   Nếu dùng chung database với bản Checkpoint thì hai trang sẽ chung danh sách khách; muốn tách riêng thì tạo database khác.
3. Trong Vercel → Settings → Environment Variables, thêm `DATABASE_URL` và `ADMIN_KEY`, rồi redeploy.

## API
- `POST /api/rsvp` – tạo/cập nhật đăng ký `{ id?, name, attending: yes|maybe|no, guests, phone?, message?, character }`
- `GET /api/rsvp` – số lượt xác nhận sẽ đến (công khai)
- `GET /api/rsvps` – toàn bộ danh sách, cần header `x-admin-key`

## Bản quyền
Nhạc "Stars Converge" và phong cách Prismatic Tour thuộc Riot Games. Dự án fan miễn phí, phi thương mại theo chính sách
[Legal Jibber Jabber](https://www.riotgames.com/en/legal). Không được Riot Games xác nhận hay tài trợ.
