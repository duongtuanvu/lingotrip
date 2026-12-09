# UX09-B36 — Phiếu kiểm thử thiết bị thật

**Trạng thái hiện tại: UNVERIFIED.** Đây là phiếu tái kiểm cho bản cần phát
hành, không phải kết quả kiểm thử. Kết quả Chromium 320/375 px và Playwright
WebKit (nếu chạy trên máy khác) không thay thế các ca trên thiết bị thật.
Tham chiếu [kế hoạch UX](../../ux/MASTER_PLAN.md), [chiến lược test](../../ux/TEST_STRATEGY.md)
và [giới hạn đo hiệu năng hiện có](../../ux/PERFORMANCE_REPORT.md).

## Chuẩn bị

- Dùng đúng commit cần kiểm thử; ghi SHA đầy đủ, model thiết bị, phiên bản
  OS/trình duyệt, chế độ tab/PWA, kích thước màn hình logic nếu biết và thời
  điểm chạy. Dùng khách thử, không tài khoản, tên, thông báo hoặc dữ liệu thật.
- Trên máy test: `git rev-parse HEAD`, `npm ci`, `npm run build`, rồi
  `npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort`.
  Điện thoại phải mở được **cùng một địa chỉ HTTPS thử nghiệm có chứng chỉ
  được tin cậy**, qua đường dẫn kiểm thử đã được cấp phép trỏ về preview.
  Địa chỉ HTTP của máy tính trong LAN không phải bằng chứng PWA hoạt động.
  Không deploy, không cấu hình hạ tầng production. Nếu không có HTTPS test
  phù hợp, giữ ca PWA/offline ở **UNVERIFIED**.
- Nếu cần đối chứng học liệu thực sự có sẵn khi online, chạy thêm
  `npm run db:local` và `npm run worker:local` trên máy test. Hai lệnh này
  dùng D1 local; không dùng DB production. Các ca đi lại/lưu tiến độ chỉ cần
  bản dựng và service worker, không cần tài khoản hay API ngoài.
- Dùng origin hoặc hồ sơ trình duyệt thử riêng cho ca lần mở đầu tiên; không
  xóa dữ liệu trên origin production hay thiết bị của người khác. Ca offline
  không bật private mode nếu đang xác minh PWA đã mở và đã lưu cache.
  Với iPhone, từ Safari dùng **Chia sẻ → Thêm vào Màn hình chính**, rồi mở
  từ biểu tượng đã thêm; ghi rõ thao tác này khác với quay lại tab Safari.

## Thẻ thao tác

| Mã | Bắt buộc trên thiết bị nào | Làm và quan sát |
| --- | --- | --- |
| A1 · Sân bay và lưu | iPhone Safari tab; Android Chrome | Mở sảnh đến Bắc Kinh, chạm sàn đi vào lối giữa, rồi chạm **biển nhận hành lý thật**. Đóng bảng và chạm **cổng Airport Express** để tới ga Đông Trực Môn. Từ ga chọn **Về sân bay**, thử **cửa taxi** tới Đông Thành. Đi một đoạn, dừng hẳn, tải lại. Bản đồ, vị trí gần mốc đã ghi và khách thử phải được giữ. Không thay hai thao tác cửa bằng mục Quanh đây. |
| A2 · Chợ và xoay | iPhone Safari tab; Android Chrome | Từ Đông Thành theo **Vào ngõ Hutong → Đi chợ địa phương**. Đi giữa hai dãy sạp, đứng cạnh một mốc, xoay dọc → ngang → dọc khi khóa xoay đã tắt. Không mất nhân vật, bản đồ hay vị trí; Quanh đây và nút toàn màn hình không che vùng chạm hoặc khuất sau mép màn hình. Chạm trực tiếp **Tôn Mỹ**, mở hội thoại bằng nút hiển thị đầy đủ, rồi đóng. Đi qua cổng **Về ngõ Hutong**; dùng **Đi chợ địa phương** để quay lại và xác nhận bản đồ. |
| O1 · Offline đã làm ấm | iPhone Safari tab **và** PWA mở từ Màn hình chính; Android Chrome | Trong **từng chế độ**, mở online và tải lại để app có cơ hội được service worker điều khiển. Ghi trạng thái chân trang “Hỗ trợ ngoại tuyến đang bật” nếu xuất hiện; dòng chữ **không** đủ để chấm PASS. Tắt cả Wi-Fi và dữ liệu di động. Tải lại tab hoặc đóng hẳn rồi mở lại PWA từ biểu tượng khi vẫn offline. Đi qua một cửa đã biết, ưu tiên **chợ ↔ Hutong**, tải lại ở điểm đến và xác nhận vị trí/lượt tương tác còn đó. Nếu cửa sổ vẫn sống nhưng không chứng minh tải lại không mạng, chưa đạt ca này. |
| O2 · Lần mở đầu tiên | iPhone Safari tab; Android Chrome | Với origin thử mới thực sự chưa mở hoặc hồ sơ thử sạch, tắt cả hai đường mạng **trước** khi nhập URL. Trang có thể báo không có mạng ở trình duyệt; đó là giới hạn dự kiến của bản chưa cache, không phải một ca warm-offline PASS. Không chạy thử bằng tab/PWA đã mở sẵn. |
| V1 · VoiceOver và nội dung không cần âm thanh | iPhone Safari thật, bật VoiceOver | Ở sân bay, mở **Nhiệm vụ → Chọn tuyến Ngày đầu ở Bắc Kinh**, đóng, rồi mở **Tương tác quanh đây**. Dùng cử chỉ VoiceOver để đọc và kích hoạt. Kiểm xem tên **Lý Mai** không bị thay bằng câu dài; có thể nghe hành động, vai trò và **Mục tiêu**; cổng Express có hành động và điểm đến. Tìm `ly mai`, rồi một chuỗi không có kết quả, rồi xóa. Ghi số kết quả hoặc lời báo không tìm thấy có được đọc một lần, không nói lặp; ô tìm không mất tiêu điểm. Mở NPC/vật thể, đọc nội dung chữ hoặc bản dịch khi **không phát âm thanh**, đóng và kiểm tra tiêu điểm quay lại nút gọi. Ghi câu nghe được, không chấm theo lời thoại giả định. |
| K1 · Không dùng chuột | Máy desktop và bàn phím thật | Dùng phím mũi tên hoặc WASD để đi. Tab tới **Tương tác quanh đây**, Enter để mở, Tab tới ô tìm rồi gõ không dấu, Tab tới kết quả và Enter để chọn. Escape để đóng; tiêu điểm phải rõ và quay lại nút gọi hoặc Quanh đây nếu đối tượng đã biến mất. Tại **Cài đặt**, bật **Giảm chuyển động**, tải lại và xác nhận vẫn điều khiển bằng bàn phím được. |
| P1 · Hiệu năng trên máy tham chiếu | Ít nhất một iPhone, một Android và một desktop đã ghi cấu hình | Tại chợ, lặp cùng đường đi qua hai dãy sạp 3 lần, không mở bảng hội thoại; ghi thời gian từ mở trang đến lúc có thể di chuyển, thời lượng đo, điều kiện mạng/cache, nhiệt/pin nếu quan sát được, tình trạng khựng và phương pháp/công cụ. Mục tiêu UX09 là 30 FPS mobile, 60 FPS desktop. Chỉ so mục tiêu khi có số đo frame trình bày từ công cụ phù hợp. Nhịp callback `requestAnimationFrame`, đồng hồ bấm giờ hay cảm giác mượt **không** xác nhận FPS phần cứng. Nếu không có công cụ, ghi quan sát và để FPS **UNVERIFIED**. |

**Bổ sung, không thay ca bắt buộc:** cài PWA trên Android nếu máy cho phép;
chạy [WebKit smoke](WEBKIT_GAMEPLAY_SMOKE.md) trên host hỗ trợ để tách riêng
lỗi engine; đo thêm đổi map lâu và bộ nhớ GPU nếu có công cụ. Kết quả phím,
màn hình ngang và âm thanh chỉ gắn với chế độ đã đo, không suy rộng từ
Android sang iPhone/PWA hay từ VoiceOver sang mọi trình đọc màn hình.

## Biên bản ngắn

`Commit | ngày giờ | mã ca | thiết bị/OS | trình duyệt/chế độ/AT | dọc/ngang | mạng/cache | đường đi/kết quả | PASS/FAIL/UNVERIFIED | ảnh/log hoặc lý do`

- **PASS:** đúng môi trường, hoàn tất thao tác, có bằng chứng hoặc ghi nhận
  quan sát cụ thể. **FAIL:** đã chạy đúng môi trường và ghi được sai lệch.
  **UNVERIFIED:** chưa chạy, nhầm môi trường, thiếu thiết bị/HTTPS/AT, bước
  bị chặn, kết quả mơ hồ, hoặc chỉ có ảnh mô phỏng. Ghi rõ blocker; không suy
  ra kết quả của ca bị chặn từ ca khác.
- Với offline ghi rõ đã tải lại/mở lại khi ngắt mạng, điểm xuất phát và điểm
  đến. Có thể ghi controller/cache từ trình kiểm tra từ xa nếu sẵn có;
  không bật lại mạng chỉ để lấy ảnh trạng thái. Học liệu phát hành cần mạng
  vẫn có thể báo ngoại tuyến: không yêu cầu cache nội dung có thể bị thu hồi.
- Nếu lưu ảnh/clip, chỉ dùng khách thử; che thông báo, địa chỉ nội bộ và thông
  tin cá nhân trước khi chia sẻ. Không cần ký duyệt hoặc thao tác production.

### Mốc thao tác đã có trong bộ test

- [Sân bay và hai cửa thật](../../../tests/e2e/ux08-airport-preview.spec.ts),
  [sân bay offline](AIRPORT_OFFLINE_REGRESSION.md),
  [đi chợ ↔ Hutong offline](OFFLINE_DEFAULT_WORLDS.md).
- [Xoay màn hình](MOBILE_ORIENTATION.md),
  [chân trang offline](OFFLINE_READY_STATUS.md),
  [Quanh đây: mô tả và tìm kiếm](NEARBY_ACCESSIBLE_RESULTS.md),
  [điều hướng bằng bàn phím](GAMEPLAY_ACCESSIBILITY.md).
