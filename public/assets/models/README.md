# Model 3D cho mascot

Mặc định web dùng **Mochi 3D**, dựng bằng code trong `mascot3d.js`, cho cả màn mở đầu lẫn phần khách tuỳ biến nhân vật. Model riêng (nếu có) chỉ thay mascot ở màn mở đầu.

Muốn dùng model của riêng bạn:
1. Chuẩn bị file **`.glb`** (khuyên dùng) hoặc `.gltf`, nên dưới 5 MB để điện thoại tải nhanh.
   Có thể nén bằng https://gltf.report hoặc `npx gltf-transform optimize in.glb mascot.glb`.
2. Đặt file vào thư mục này và ghi đường dẫn vào `mascot3d.model` trong `public/config.js` (vd. `'assets/models/mascot.glb'`).
3. Model tự được căn giữa và chỉnh cỡ cho vừa sân khấu. Chỉnh thêm bằng `scale`, `offsetY`, `rotateY` trong `config.js`.
4. Nếu model có animation, clip tên chứa `idle` sẽ chạy liên tục; khi khách chạm, web tìm clip tên chứa
   `jump`, `dance`, `wave`, `happy`… để phát, không có thì dùng chuyển động nhún/xoay có sẵn.

Lưu ý bản quyền: chỉ dùng model bạn có quyền sử dụng (tự làm, đặt người làm, hoặc mua/tải với giấy phép
cho phép dùng lại, ví dụ CC-BY trên Sketchfab, nhớ ghi tên tác giả). Không dùng model trích xuất từ file game:
repo này public, file sẽ ai cũng tải được và repo có thể bị yêu cầu gỡ.
