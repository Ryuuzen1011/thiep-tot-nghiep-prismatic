// ======================================================
//  SỬA THÔNG TIN CỦA BẠN Ở ĐÂY
// ======================================================
window.INVITE = {
  graduate: 'Nguyễn Thế Minh Đức',    // tên người tốt nghiệp
  className: 'AT19D',                 // lớp
  school: 'Học viện Kỹ thuật Mật mã',
  major: 'Ngành An toàn thông tin',
  // Thời gian buổi lễ (giờ Việt Nam, định dạng ISO). Giờ 08:00 là tạm, sửa khi có lịch chính thức.
  eventISO: '2027-01-28T08:00:00+07:00',
  timeText: '08:00 sáng, Thứ Năm, 28/01/2027',
  venue: 'Học viện Kỹ thuật Mật mã',
  address: 'Số 141 Chiến Thắng, Tân Triều, Thanh Trì, Hà Nội',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=H%E1%BB%8Dc+vi%E1%BB%87n+K%E1%BB%B9+thu%E1%BA%ADt+M%E1%BA%ADt+m%C3%A3+141+Chi%E1%BA%BFn+Th%E1%BA%AFng',
  contact: 'Zalo: 09xx xxx xxx',

  // Nơi lưu đăng ký của khách.
  //  - Để trống: dùng API /api/rsvp đi kèm repo (chạy local bằng `npm run dev`, hoặc deploy Vercel).
  //  - GitHub Pages không chạy được API, nên dán URL Web App của Google Apps Script vào đây
  //    (xem google-apps-script/README.md). Dữ liệu sẽ lưu vào Google Sheet của bạn.
  // Mascot 3D ở màn mở đầu (mascot3d.js).
  //  - Có file model .glb/.gltf (bạn được phép sử dụng) -> đặt đường dẫn vào `model`, web tự dùng model đó.
  //  - Để trống hoặc tải lỗi -> dùng Mochi 3D dựng bằng code (cũng là nhân vật khách tuỳ biến trong hậu trường).
  //  - Máy không hỗ trợ WebGL -> tự quay về nhân vật 2D.
  mascot3d: {
    model: '',        // vd. 'assets/models/mascot.glb' (chỉ thay mascot ở màn mở đầu)
    scale: 1,        // phóng to/thu nhỏ model riêng
    offsetY: 0,      // nâng/hạ model riêng
    rotateY: 0,      // xoay model riêng (độ)
  },

  rsvpEndpoint: 'https://script.google.com/macros/s/AKfycbzvnfR91H_TaEJ8mTP1V-63cTiVJlxczMfzzIfLILOHQ_36XES0AnAcCC7ZVU6qb3amFg/exec',

  // Nhạc nền. Đặt file mp3 vào public/assets/music/ (xem README trong thư mục đó).
  // Nhạc tự phát khi khách bấm "Mở vé" (trình duyệt chặn tự phát trước khi người dùng bấm).
  music: {
    volume: 0.45, // 0 → 1
    // Khách chọn bài trong bảng nhạc; mở trang phát ngẫu nhiên, hết bài tự sang bài sau. Thêm bài: chép một khối { ... } và sửa.
    // beats: bản đồ nhịp trống cho hiệu ứng (tạo bằng tools/beatmap.html), bỏ trống thì web tự nghe nhịp.
    tracks: [
      {
        src: 'assets/music/stars-converge.mp3',
        beats: 'assets/music/stars-converge.beats.json',
        title: 'Stars Converge',
        artist: 'DJ Sona, Tsu Nami · Teamfight Tactics',
      },
      {
        src: 'assets/music/slow-groovin.mp3',
        beats: 'assets/music/slow-groovin.beats.json',
        title: 'Slow Groovin\'',
        artist: 'Disconauts · Teamfight Tactics',
      },
    ],
  },

  // Các "stat" hiện ra trong setlist. Mỗi stat mở khoá 1 trait cho nhân vật.
  // value: số thập phân dùng dấu phẩy (vd. '4,5'), hàng nghìn dùng dấu chấm (vd. '1.640').
  // unlock: "<nhóm>:<id>" lấy từ danh sách TRAITS trong character.js
  // badge (tuỳ chọn): chữ hiện trên huy hiệu lớn ở slide đó (vd. 'CLEAR')
  stats: [
    {
      kicker: 'Hành trình của mình',
      value: '4,5',
      unit: 'Năm',
      text: 'Đại học với 157 tín chỉ, từ năm 2022 đến ngày bảo vệ 19/12/2026. Đi học, nghỉ học và… suy nghĩ có nên đi học không.',
      unlock: 'outfit:hoodie',
    },
    {
      kicker: 'Chỉ số sinh tồn',
      value: '119',
      unit: 'Deadline',
      text: 'Đã vượt qua. Những đêm thức đến 2-3h sáng đã được đền đáp.',
      unlock: 'face:sleepy',
    },
    {
      kicker: 'Cày cuốc',
      value: '14',
      unit: 'Phiên bản đồ án',
      text: 'Mới ra được đồ đẹp. Món cuối cùng cày xong lúc 3:54 sáng.',
      unlock: 'aura:fire',
    },
    {
      kicker: 'Final boss',
      value: '1',
      unit: 'Đồ án tốt nghiệp',
      text: 'Đã bị hạ gục ngày 19/12/2026. Chính thức phá đảo ải đại học!',
      badge: 'CLEAR',
      unlock: 'item:diploma',
    },
    {
      kicker: 'Phần thưởng',
      value: '∞',
      unit: 'Lời cảm ơn',
      text: 'Dành cho những người đã ở bên mình suốt chặng đường. Trong đó có bạn.',
      unlock: 'hat:grad',
    },
  ],
};
