# Tiến độ dự án: Thiệp mời lễ tốt nghiệp

Cập nhật: 30/12/2026 (lần 3). Người tốt nghiệp: **Nguyễn Thế Minh Đức**, lớp AT19D, ngành An toàn thông tin, Học viện Kỹ thuật Mật mã.
Buổi lễ (giờ tạm): 08:00, Thứ Năm 28/01/2027, số 141 Chiến Thắng, Tân Triều, Thanh Trì, Hà Nội.

## 1. Tổng quan

Có ba repo. **Prismatic** và **3D** hiện có thư mục `public/` **giống hệt nhau** (cùng giao diện, cùng Mochi 3D, cùng Google Sheet); sửa một bên thì copy sang bên kia.

| | Prismatic (bản chính) | 3D | Checkpoint (bản đầu) |
|---|---|---|---|
| Thư mục | `grad-tour-prismatic/` | `grad-tour-3d/` | thư mục gốc |
| Repo | [thiep-tot-nghiep-prismatic](https://github.com/Ryuuzen1011/thiep-tot-nghiep-prismatic) (public) | [thiep-tot-nghiep-3d](https://github.com/Ryuuzen1011/thiep-tot-nghiep-3d) (public) | [thiep-tot-nghiep-checkpoint](https://github.com/Ryuuzen1011/thiep-tot-nghiep-checkpoint) (private) |
| Link | https://ryuuzen1011.github.io/thiep-tot-nghiep-prismatic/ | https://ryuuzen1011.github.io/thiep-tot-nghiep-3d/ | chưa deploy |
| Lưu đăng ký | Google Sheet (chung) | Google Sheet (chung) | API Node + file JSON / Postgres |
| Thông tin cá nhân | đã cập nhật | đã cập nhật | vẫn là mẫu |

Vì Prismatic và 3D dùng **chung một Google Sheet**, khách đăng ký ở link nào cũng vào cùng danh sách. Chỉ nên gửi khách **một** link.

## 2. Luồng của thiệp

1. **Mở đầu**: logo PRISMATIC GRAD TOUR, sân khấu mini với **Mochi 3D**, tên chạy màu hologram, banner "Chạm vào mình thử xem!", nút **Mở vé**.
2. **Setlist** (story 7 giây/slide): 5 stat, mỗi stat mở khoá 1 trait. Slide "Trùm cuối" có huy hiệu **CLEAR**.
3. **Vé mời**: thông tin buổi lễ dạng vé concert, đếm ngược, số người đã xác nhận.
4. **Hậu trường**: khách tuỳ biến **Mochi 3D** (màu, mũ, biểu cảm, trang phục, aura, phụ kiện).
5. **Check-in** (RSVP): tên, có đến không, số người, SĐT, lời nhắn.
6. **Backstage Pass**: thẻ kết quả có Mochi 3D của khách, thêm vào Google Calendar, tải ảnh thẻ PNG, sửa lại.

Quay lại được ở mọi màn: nút "‹ Quay lại", nút Back/vuốt của điện thoại, "↻ Xem lại setlist", "🎟 Xem lại vé mời".

## 3. Tính năng hiện có

### Nội dung
- Tên, lớp, ngành; "4,5 năm" (~1.640 ngày); đếm số kiểu Việt Nam (`4,5`, `1.640`).
- Huy hiệu CLEAR (trường `badge` trong stat). Lớp/ngành/trường hiện trên vé và trong Google Calendar.
- **Tên người tốt nghiệp** ở màn mở đầu và trên vé mời: chữ hologram chạy màu (class `.holo-name`), chạy cả trên điện thoại.

### Mochi 3D (`mascot3d.js`, three.js 0.188 từ CDN jsDelivr)
- Nhân vật gốc của thiệp (mochi tím tai nhọn), toon shading + viền kiểu anime, dựng hoàn toàn bằng code.
- Dùng ở: màn mở đầu (cố định áo cử nhân, mũ tốt nghiệp, cầm bằng, màu lilac), hậu trường, thẻ pass, ảnh trong các ô lựa chọn / thẻ mở khoá / ô check-in, ảnh thẻ tải về.
- Đủ trait của `character.js`:
  - **Màu**: 9 màu. **Mũ**: không (tóc vểnh), tốt nghiệp (tua đung đưa), vương miện, hào quang, mũ len, băng đô tai mèo.
  - **Biểu cảm**: tròn xoe (chớp mắt), vui vẻ, nháy mắt, mắt sao, cười lớn, mắt tim, ngạc nhiên, kính râm, thức trắng (chữ z bay).
  - **Trang phục**: áo thun, vest, áo cử nhân, jester, hoodie. **Aura**: phát sáng, lấp lánh, cầu vồng, lửa.
  - **Phụ kiện**: bó hoa, bóng bay, tay cầm game, bằng tốt nghiệp.
- Chạm vào: nhảy / xoay / vẫy tay / nhún / lắc + đổi biểu cảm + bong bóng thoại + tim/sao bay ra; chạm 5 lần liên tục → chóng mặt. Đầu nhìn theo chuột / chỗ chạm. Nhún theo nhịp trống.
- Chỉ vẽ khi màn đang hiện; điện thoại 30 FPS. Máy không có WebGL → tự dùng nhân vật 2D (`character.js`).
- `app.js` vẽ nhân vật qua `window.CharView` (mặc định 2D; `mascot3d.js` thay bằng 3D và phát sự kiện `charview-ready`).
- Trang `/admin` vẫn hiện nhân vật của khách bằng 2D.
- Tuỳ chọn: `mascot3d.model` trong `config.js` = đường dẫn file `.glb` để thay Mochi ở **màn mở đầu** (hiện để trống).

### Nhạc nền (`music.js`)
- **Chọn bài** trong bảng nhạc: danh sách ở `music.tracks` (`config.js`), mở trang phát ngẫu nhiên một bài, hết bài tự chuyển sang bài kế tiếp (lặp vòng), khách chọn bài bất cứ lúc nào. Đang có Stars Converge và Slow Groovin' (`slow-groovin.mp3`, 2:55, 89,5 BPM); mỗi bài một bản đồ nhịp.
- Bài **Stars Converge (2026 Convergence Fest Theme)**. File `public/assets/music/stars-converge.mp3` (3,05 MB, 3:08).
- Tự phát ở lần bấm đầu, tạm dừng khi chuyển tab. Thanh nhạc: phát/tạm dừng, tắt tiếng, thanh âm lượng ngay trên thanh; bảng mở rộng có tua. Phím **M** tắt tiếng; Media Session; nhớ âm lượng.
- Web Audio gom một chỗ: Chrome/Edge phân tích qua `captureStream`; Safari/Firefox qua GainNode (chỉnh âm lượng được trên iPhone).
- Có 2 analyser: `analyser` (mượt, để vẽ spectrum) và `beatAnalyser` (không làm mượt, để bắt nhịp). `BGMusic.latency` = độ trễ ra loa.

### Đồng bộ theo nhạc (`spectrum.js`) — cập nhật 30/12
- **Bản đồ nhịp dựng sẵn**: `assets/music/stars-converge.beats.json` (tempo **139,5 BPM**, 440 nhịp trống + độ mạnh, mức bass mỗi 20ms). Nhịp lấy theo vị trí đang phát của bài (`audio.currentTime`, trừ độ trễ ra loa) nên khớp tuyệt đối, kể cả khi tua/lặp.
- Không có bản đồ → tự bắt nhịp trực tiếp (spectral flux dải 40–150 Hz), kém chính xác hơn.
- Biến CSS đặt trên các khối sân khấu: `--kick` (xung mỗi nhịp trống), `--bass`, `--mid`, `--high` (0→1); `window.StageBeat` cho JS.
- **Loa**: màng loa được đặt transform trực tiếp mỗi khung hình (biến `--spk` trên từng loa), **dùng nhịp riêng (`spkKick`) bắt mọi nhịp trống như bản cũ**, nảy mạnh (mức ~0,6–0,8, màng loa phóng 24%) + glow hồng đậm. Các hiệu ứng khác vẫn chỉ theo nhịp mạnh.
- **Chỉ nhịp trống mạnh** (độ mạnh > 0,35 trong bản đồ nhịp) mới bật hiệu ứng, cường độ 0,5–0,85; ~8 nhịp / 8 giây.
- Theo **kick**: khán giả nhảy (7px), lightstick nảy, quả cầu disco glow, đèn chiếu trên giàn sáng lên, màn LED, chấm LIVE, sàn LED sáng, con số setlist nảy, đếm ngược / thẻ pass / thanh nhạc glow, pháo hoa (khi kick > 0,6), Mochi nhún, loé rất nhẹ đáy màn hình.
- Theo **bass**: ánh sàn, vòng đèn sau con số. **Mid**: lightstick sáng, nốt nhạc bay dày hơn. **High**: laser, đốm phản chiếu disco.
- Biến nhịp chỉ cập nhật ~20 lần/giây (điện thoại ~11) và chỉ trên khối đang hiện, để đỡ tính lại style.
- **Đèn spotlight lớn ở nền KHÔNG đồng bộ nhạc** (chiếu đều, đỡ chói).
- Đổi bài nhạc: chạy `npm run dev`, mở `/tools/beatmap.html?src=../assets/music/ten-bai.mp3`, đợi xong, lưu kết quả thành `ten-bai.beats.json` cạnh file nhạc, rồi thêm một khối vào `music.tracks` trong `config.js`.

### Hiệu ứng khác
- Sân khấu nền: spotlight quét, laser, mảnh pha lê, confetti, quả cầu disco + đốm phản chiếu, khán giả blob cầm lightstick, spectrum hologram.
- **Quả cầu disco 2D** (SVG trong `index.html`): **không xoay**; ô gương phẳng tím, vài ô loé trắng → cyan lần lượt, 4 ngôi sao lấp lánh, glow trắng-tím (mạnh hơn chút theo nhịp). Đốm phản chiếu khắp phòng **không quay**, chỉ lấp lánh tại chỗ.
- Viền hologram trên các khung chỉ xoay khi rê chuột vào; màn LED đứng màu. Con số lớn ở setlist chuyển màu liên tục (`.big-value b`).
- Sân khấu mini màn mở đầu: giàn đèn 5 đèn chiếu, màn LED "LIVE", 2 loa, sàn LED, khói.
- Pháo hoa + nốt nhạc (`stage-fx.js`). Con trỏ chuột (`cursor-fx.js`): vòng sáng, vệt sao, gợn sóng khi bấm; điện thoại chỉ có gợn sóng.

### Thêm mới 30/12 (lần 3)
- **Khối pha lê 3D** cạnh chữ PRISMATIC (`prism.js`): tự xoay ~7 giây/vòng, kéo ngang để xoay, thả ra còn đà.
- **Mở vé** (`show-fx.js`): pha lê xoay nhanh, toả tia cầu vồng, loé sáng rồi chuyển màn.
- **Vé mời** nghiêng theo chuột, có vệt hologram. Điện thoại: nghiêng theo cảm biến của máy (`show-fx.js`, cần https; iPhone phải chạm vào vé để cho phép); không có hoặc không cho phép thì kéo ngón tay trên vé.
- **Pháo giấy** khi vừa check-in xong (không bắn khi khách chọn "không đến được").
- Quả cầu disco đổi vị trí theo màn (`body[data-screen]`) để không đè chữ PRISMATIC, nút "Bỏ qua", bảng chọn hậu trường.
- Sửa link thiệp trong Google Calendar (trước đây thiếu tên trang).
- Máy bật "giảm chuyển động" thì bỏ qua các hiệu ứng trên. Đã test giả lập, chưa test điện thoại thật.

### Thêm mới 31/12 (lần 4)
- **Xoay Mochi**: kéo ngang (chuột / ngón tay) hoặc phím mũi tên để xoay 360 độ, thả ra còn đà một chút, dừng 0,6 giây rồi tự quay về hướng ban đầu (`enableTurn`, `turn` trong `mascot3d.js`).
- **Âm thanh** (`sfx.js`): tự tổng hợp bằng Web Audio, không có file. Bảng `RULES` cuối file chọn tiếng cho từng nút; Mochi có giọng theo biểu cảm; mở vé có tiếng `prism`, loé ở 0,85 giây khớp `show-fx.js`. Âm lượng và tắt tiếng đi theo trình phát nhạc.
- **Dòng hướng dẫn** (`hints.js`): mỗi phần tương tác có một dòng `data-hint`, chỉ mất khi khách thao tác lần đầu với đúng phần đó. Mỗi lần mở hoặc tải lại thiệp thì hiện lại từ đầu.
- **"Xem lại setlist"** ở vé mời đưa về trang đầu có Mochi và nút "Mở vé".
- **Mochi tự ngó quanh** 0,8–2 giây một lần (`nextLook` trong `mascot3d.js`).
- **Thanh nhạc** chỉ còn spectrum mini (7 cột theo nhạc thật) và tên bài; bấm vào mới mở bảng phát/tạm dừng, tua, âm lượng.
- **Màn chào** (`welcome.js`): "Sử dụng kèm tai nghe và mở trên web máy tính…", chờ khách chạm hoặc bấm phím rồi mới mờ dần vào trang chính.

### Hiệu năng / điện thoại (`perf.js`)
- **Độ nét Mochi và số cột phổ nhạc** luôn hết cỡ trên mọi máy, chỉ giảm theo `Perf.drops` khi đo thấy giật (bắt đầu đo sau 4 giây). Cửa sổ hẹp trên máy tính không còn bị coi là máy yếu.
- **Tự cân tỉ lệ theo màn hình** (`fit.js` + khối cuối `style.css`): màn mở đầu và setlist được đo rồi phóng / thu cho vừa đúng một màn hình; các màn còn lại phóng to trên tablet và cuộn được. Điện thoại cầm ngang có bố cục hai cột. Trên điện thoại, nút nhạc ở vé / hậu trường / check-in / thẻ pass nằm góc trên và ẩn khi cuộn xuống. Máy tính giữ nguyên như cũ.
- Bật class `.lite` cho điện thoại/máy yếu. **Đo liên tục mỗi 3 giây**: hai lần liền có > 30% khung hình chậm thì tự hạ đầy đủ → `.lite` 60 FPS → `.lite` 30 FPS → `.low` (không tự nâng lại), phát sự kiện `perfchange` để 3D giảm độ phân giải.
- `.lite`: bỏ kính mờ, blend mode, filter trên phần tử động, animation nền. Mọi canvas và 3D dùng chung nhịp vẽ `Perf.gap` (tối đa 60–72 FPS). Ép chế độ: `?fx=full` hoặc `?fx=lite`.
- Canvas spectrum và pháo hoa luôn vẽ ở độ phân giải 1x. Mochi 3D: điện thoại độ phân giải 1,25x.
- Khối "tăng fps" cuối `style.css` bỏ blur / blend mode / drop-shadow trên phần tử chuyển động, thay bằng quầng sáng vẽ sẵn.
- Ảnh 3D trong các ô lựa chọn ở hậu trường được **tạo dần từng ảnh** (có ô chờ nhấp nháy) thay vì tạo cùng lúc. Đếm ngược chỉ đổi chữ số, không dựng lại HTML mỗi giây.
- Đã test giả lập 360×640, 390×844, 1280×820 (Edge, không GPU). Số FPS đo trong môi trường này dao động mạnh (7–43 FPS cùng một màn), không phản ánh đúng máy thật. **Chưa test điện thoại thật.**

## 4. Lưu đăng ký (backend)

**Google Apps Script + Google Sheet** (GitHub Pages không chạy được `api/`).
- Code: `google-apps-script/Code.gs`, hướng dẫn: `google-apps-script/README.md`.
- URL (trong `public/config.js` → `rsvpEndpoint`, cả 2 repo):
  `https://script.google.com/macros/s/AKfycbzvnfR91H_TaEJ8mTP1V-63cTiVJlxczMfzzIfLILOHQ_36XES0AnAcCC7ZVU6qb3amFg/exec`
- Script và Sheet trên **Gmail cá nhân**, dữ liệu ở tab `RSVP`. Mật khẩu admin = `ADMIN_KEY` trong Thuộc tính tập lệnh của Apps Script.
- Sửa `Code.gs`: **Triển khai → Quản lý các bản triển khai → Sửa → Phiên bản: Mới** để giữ URL.
- Dự phòng: API Node (`api/`, `lib/store.js`) khi để trống `rsvpEndpoint` và chạy `npm run dev` / Vercel.
- **Xem danh sách**: Google Sheet, hoặc `…/admin` của link (có tải CSV).

## 5. Cấu trúc file (`public/`, giống nhau ở 2 repo)

```
public/
├─ index.html, admin.html
├─ config.js        ★ SỬA NỘI DUNG Ở ĐÂY: tên, giờ, địa điểm, stat, nhạc (+ beats), mascot3d, rsvpEndpoint
├─ perf.js          chế độ nhẹ (chạy trong <head>)
├─ app.js           luồng màn hình, setlist, Lab, RSVP, thẻ pass, quay lại, CharView
├─ character.js     nhân vật 2D (dự phòng) + danh sách trait
├─ mascot3d.js      Mochi 3D + viewer + ảnh tĩnh
├─ mascot-fx.js     tương tác nhân vật 2D (dự phòng)
├─ music.js         trình phát + Web Audio
├─ fit.js           tự cân tỉ lệ theo màn hình (điện thoại, tablet, xoay ngang)
├─ spectrum.js      phổ nhạc + bắt nhịp + loa
├─ stage-fx.js      pháo hoa, nốt nhạc
├─ cursor-fx.js     hiệu ứng con trỏ
├─ prism.js         khối pha lê 3D cạnh logo
├─ show-fx.js       hiệu ứng mở vé, vé nghiêng, pháo giấy
├─ rsvp-client.js   chọn nơi lưu đăng ký
├─ shared.css, style.css
├─ tools/beatmap.html               tạo bản đồ nhịp cho bài nhạc
└─ assets/music/stars-converge.mp3, stars-converge.beats.json
   assets/models/README.md           hướng dẫn dùng model .glb riêng
```
Ngoài `public/`: `.github/workflows/pages.yml` (push `main` → deploy, gắn `?v=<commit>` chống cache), `google-apps-script/`, `api/`, `lib/`, `dev-server.js`.

## 6. Cách làm việc tiếp

- **Chạy local**: trong thư mục repo chạy `$env:PORT=3001; npm run dev` (3D: `3002`). Không dùng Live Server.
  Lưu ý: gửi thử ở local **ghi vào Sheet thật**; muốn test riêng thì tạm để trống `rsvpEndpoint`.
- **Đưa lên mạng**: commit + `git push` lên `main`, ~1 phút sau link cập nhật. Thấy bản cũ thì Ctrl+Shift+R.
- **Giữ 2 repo giống nhau**: sửa trong `grad-tour-prismatic/public/` rồi copy file đã sửa sang `grad-tour-3d/public/`.
- **Git**: máy chưa cấu hình `user.name`/`user.email`; các commit dùng `Ryuuzen1011 <81714975+Ryuuzen1011@users.noreply.github.com>`.

## 7. Việc còn lại / nên làm

- [ ] **Chốt giờ buổi lễ** trong `config.js` (`eventISO`, `timeText`) — 08:00 là giờ tạm.
- [ ] Sửa các **stat** cho đúng thực tế (137 deadline, 812 ly cà phê… là số mẫu); điền `contact`.
- [ ] Thử trang `/admin` bằng `ADMIN_KEY` thật.
- [ ] **Test trên điện thoại thật** (iPhone Safari + Android): âm lượng iPhone, **độ mượt (bạn báo hơi lag — cần biết máy / trình duyệt / màn nào)**, độ khớp nhịp loa, ảnh 3D trong hậu trường.
- [ ] Chọn **một** link để gửi khách (Prismatic hoặc 3D) vì dùng chung Sheet.
- [ ] Rủi ro bản quyền: repo public chứa file mp3 của Riot.
- [ ] File `pengu_pengu.glb` vẫn ở thư mục gốc trên máy (không nằm trong repo nào). Đã xoá khỏi repo Prismatic, nhưng vẫn còn trong **lịch sử commit** `8667ffe`, `d302bea`.
- [ ] Repo Checkpoint còn thay đổi chưa commit (`shared.css`, `app.js`, `dev-server.js`, `.gitignore`, `visualizer.js`…), cần quyết định giữ hay bỏ.

## 8. Nhật ký thay đổi

### Prismatic (`thiep-tot-nghiep-prismatic`)
| Commit | Nội dung |
|---|---|
| `d2f42e6` | Tách bản Prismatic thành repo riêng |
| `0999e4f` | Thông tin Minh Đức, huy hiệu CLEAR, spectrum nhạc |
| `c443ba6` | Chạy trên GitHub Pages, backend Google Apps Script |
| `529e6fc` → `7318e08` | Kết nối Apps Script (công ty) → chuyển sang Gmail cá nhân |
| `b3d253f` | Chống cache sau deploy, màu tối cho ô autofill |
| `c8ebd81` | Mascot 2D tương tác, sân khấu mini, thêm hiệu ứng nền, tắt tiếng/âm lượng trên thanh nhạc |
| `e082656` | Hiệu ứng con trỏ |
| `216ba27` | Chức năng quay lại |
| `44b544a` | Mascot 2D đẹp hơn + chế độ nhẹ chống giật trên điện thoại |
| `8667ffe`, `d302bea` | Thử model pengu 3D + chỉnh cho hợp theme (đã bỏ) |
| `cee0968` | **Chuyển sang Mochi 3D** (giống repo 3D); đèn nền chiếu đều; **bản đồ nhịp**, loa khớp nhịp |
| `1c412ed` | Tên chạy màu hologram ở màn mở đầu và vé mời |
| `cdfd558` | Cập nhật TIEN-DO.md |
| `94d49f8` | Giảm lag: tự hạ hiệu ứng liên tục, hiệu ứng nhịp dùng opacity/transform, ảnh 3D tạo dần, bớt animation mỗi khung hình |
| `4ac5940` | Trả lại glow theo nhạc (disco, loa, sàn LED, lightstick, thẻ pass, đếm ngược, thanh nhạc); giảm nhịp: chỉ nhịp mạnh, biên độ nhẹ hơn |
| `72993a8` | Quả cầu disco 2D không xoay, ô gương loé, sao lấp lánh; đốm phản chiếu thôi quay |

### 3D (`thiep-tot-nghiep-3d`)
| Commit | Nội dung |
|---|---|
| `29fc001` | Tạo repo: Mochi 3D ở màn mở đầu, hỗ trợ model .glb, dùng chung Sheet |
| `2379334` | Thử nhân vật chim cánh cụt "Pim" (đã bỏ) |
| `1d048eb` | Mochi 3D cho cả phần tuỳ biến nhân vật, ảnh thumbnail và ảnh thẻ 3D |
| `76175ca` | Sửa lỗi mất tên ở màn mở đầu; tách nhịp kick/bass/mid/high |
| `a613716` | Đèn nền chiếu đều; bản đồ nhịp, loa khớp nhịp |
| `49c2980` | Tên chạy màu hologram |
| `f3dacf3` | Cập nhật TIEN-DO.md |
| `08ea910` | Giảm lag (giống Prismatic `94d49f8`) |
| `adae9f5` | Trả lại glow, giảm nhịp (giống `4ac5940`) |
| `88096c5` | Quả cầu disco 2D (giống `72993a8`) |

### Checkpoint
`f87660e` (bản đầu) → `f288f58` (tông xanh neon) → `95cd44d` (nhạc nền, mascot Mochi 2D, HTTP Range).

## 9. Nguồn tham khảo

- Discord Checkpoint 2026: https://discord.com/blog/checkpoint-2026-discover-your-stats-cook-up-a-unique-character
- TFT Set 19 Prismatic Tour: https://teamfighttactics.leagueoflegends.com/en-us/set-overview/tft-set-19-prismatic-tour/
- Chính sách dự án fan của Riot: https://www.riotgames.com/en/legal
- three.js: https://threejs.org
