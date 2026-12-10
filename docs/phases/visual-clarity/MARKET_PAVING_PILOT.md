# Thử độ rõ phần cảnh chợ Bắc Kinh

**Thử nghiệm cục bộ, không đổi mặc định / production.** Dùng `?market-clarity=paving` trên chợ Cartoon; bỏ tham số để xem nguyên bản. Không ảnh hưởng Classic, Legacy, ID vật thể, đường đi, nhân vật, animation, camera, vùng bấm, sự kiện, lưu game hay asset ngoại tuyến.

## Đo từ browser thực thi Phaser

| Profile Chromium Linux | CSS canvas | Backing canvas | DPR emulated | Zoom camera |
| --- | ---: | ---: | ---: | ---: |
| Desktop viewport 1360×900 | 1190×668 | 1190×668 | 1 | 1.566 |
| Mobile viewport 375×812 | 345×428 | 345×428 | 3 | 0.820 |

Canvas có smoothing bật với chất lượng `low`. Ở mobile, ảnh canvas screenshot là 1035×1284 px, nhưng game chỉ raster 345×428 px: không có mẫu ảnh riêng cho mỗi điểm vật lý. Đây là một nguyên nhân chung khiến cảnh nhìn mềm, không riêng các ảnh gốc. So sánh trên viewport emulated, không phải iPhone thật.

- Sàn là hình vẽ vector trong `layered-market.ts`, không phải ảnh low-res. Đường mạch chuẩn rộng 0,55 px trong hệ camera (0,45 CSS px ở zoom 0,820), alpha 0,19–0,25.
- Asset browser đã giải mã: mái xa 560×240, mái quầy 224×240, nhà sát chợ 342×450, cân 356×371. Tại 375 px, chiều cao hiển thị lý thuyết của nhà là 150×0,820 = 123 CSS px, nhỏ hơn 450 px ảnh gốc ngay cả ở DPR3 (369). Cân cũng dư độ phân giải nguồn; mái quầy và mái xa hụt một ít ở DPR3. Không phóng toàn bộ ảnh gốc bằng nội suy.
- Pilot dùng độ rộng 0,92 px cho **cùng** đường mạch (+0,07 alpha, cùng màu) và một nét mỏng ở mép bệ sát dãy nhà. Không thêm texture. Ở ảnh so sánh thật, đường ron nhìn rõ hơn; hình nhà / quầy không được làm nét bằng thay đổi này, và không đánh giá rằng toàn cảnh đã hết mờ.

## Hai hướng tiếp theo cần so sánh A/B

1. Thử surface HiDPI có giới hạn riêng trong chợ, ví dụ 1,5× ở màn hình DPR ≥2, **giữ nguyên** kích thước CSS, camera và tọa độ chạm. Đừng thêm một tùy chọn `resolution` không được Phaser 3.90 Canvas hỗ trợ; `ScaleManager` hiện nối backing size với game size. Nếu thử lớp chuyển đổi Canvas context, áp hệ số tới mọi lần `setTransform` thực sự raster vào context chính (Phaser đặt lại ma trận khi vẽ sprite, graphics, mask và clear), không chỉ gọi `ctx.scale()` một lần. Thử vòng đời resize, xoay máy, fullscreen, zoom, camera, chạm chính xác và không tăng draw calls. 1,5× có thể tăng khoảng 2,25× số pixel ghi mỗi khung; đó là dự báo diện tích chứ không phải kết quả FPS.
2. Nếu thiếu hiệu năng, giữ backing hiện tại và vẽ lại góc cạnh quan trọng theo kích thước hiển thị: cân/quầy cần rìa và chi tiết vật liệu phân biệt được, dãy nhà giữ đúng độ mềm phối cảnh xa. Kiểm thử crop gần/xa với cùng camera/ánh sáng, ưu tiên vài asset tĩnh thật sự thiếu mẫu trước. Không đổi lọc toàn bộ sang nearest-neighbor vì biến phong cách mềm thành răng cưa. Tách renderer HiDPI khỏi preview chỉnh asset để biết thay đổi nào mang lại cải thiện.

## Kiểm thử

- PASS: Vite production build, typecheck, language release check, scoped ESLint/Prettier, 6 Node market-cartoon. Không có thay đổi Worker hay D1.
- PASS: 2 Chromium Playwright trên desktop DPR1 và 375 px DPR3, cùng vị trí/camera, cùng danh sách texture/NPC, ảnh trước và sau. Nhật ký đo backing/kích thước ảnh nguồn từ browser. Chưa kiểm thử thiết bị thật, WebKit hay FPS; không sửa production.

## Bản thử HiDPI 2×

`?market-clarity=hidpi` thử một cách khác, **không bật** nét mạch/bệ của pilot ở trên. Chỉ chợ Cartoon, DPR từ 2 và giới hạn 2.500.000 pixel backing. Dùng API công khai Phaser `Scale.NONE`, `resize` và CSS zoom nghịch đảo; không thay CanvasRenderer hay monkeypatch context. Camera vẫn tính trên viewport CSS, zoom raster đổi tỷ lệ backing, Phaser tiếp tục dùng kích thước hiển thị thật để tính tọa độ trỏ. Các map khác trong phiên thử và viewport vượt giới hạn vẫn raster 1×; chế độ của game mặc định không đổi.

Với Chromium Linux mobile 375 px, DPR3: backing **345×428 → 690×856**, tức 2× trên từng chiều (147.660 → 590.640, **4× pixel**); canvas CSS vẫn 345×428. Cùng tâm camera (-48,0; 331,3), zoom hiển thị 0,820, ảnh nguồn, nhân vật, fixture và cách hiển thị nhãn. Hai ảnh là cùng khung camera thật, crop và thu cùng tỉ lệ, không lọc làm nét, không phải concept art. Sàn/mép bàn và chi tiết mái nhìn rõ hơn. Đồ họa nguồn và phong cách không đổi; giới hạn asset xa vẫn có thể thấy khi phóng.

- PASS: build, typecheck, content validation, scoped lint/format. Playwright 3 PASS (2 A/B mạch sàn + 1 màn HiDPI), 1 intentional skip desktop của bài chỉ chạy chạm. Ở HiDPI, 375→390 px vẫn đúng kích thước; chạm đất đi tới điểm mục tiêu rồi chạm đúng Tôn Mỹ. Worker API cục bộ không chạy trong lần này; tình huống mở qua nội dung dự phòng có sẵn, không phải kiểm thử Worker/API.
- Chưa đo FPS, pin/bộ nhớ thiết bị, WebKit, xoay màn hình, fullscreen hay chuyến đi qua map khác trong phiên thử. Không xem 4× pixel là 4× thời gian hay một kết quả hiệu năng. Không bật mặc định, đưa lên GitHub hoặc deploy.

## So sánh 2× và 3× trên cùng cảnh

- Thêm lựa chọn thử riêng `?market-clarity=hidpi3`. Trên chợ Cartoon, DPR ≥3 và đủ ngân sách 2.500.000 pixel, 345×428 CSS được vẽ ở backing **1035×1284**. Không đổi CSS, góc camera, texture, nhân vật hoặc điều khiển. Chế độ 2× cũ và 1× mặc định không đổi.
- 3× dùng khoảng **2,25 lần** số pixel/khung so với 2× (9 lần so với 1×); đó không phải số đo FPS. Nếu màn hình/scene không đủ điều kiện, chỉ chế độ thử lùi 2× hoặc 1×.
- Chromium desktop/mobile: 3 ca pass, 1 skip theo thiết kế. Mobile 375 px DPR3 giữ nguyên phép chiếu, phóng tới 390 px vẫn đúng, chạm đất và chạm Tôn Mỹ đúng. Viewport lớn được kiểm chứng lùi về 2×. Hội thoại cục bộ dùng fallback khi API không chạy. Build/TypeScript/lint đạt; chưa thử FPS, WebKit hoặc máy thật. Không bật mặc định hoặc deploy.

## Canvas 5× và độ nét chữ

- Phát hiện nhãn nổi của Phaser có texture chữ 1× độc lập với Canvas. Trong ảnh cố định, nhãn “Sạp trái cây” chỉ có 64 pixel nguồn bề ngang ở bản thử Canvas 3× cũ. `?market-clarity=hidpi3&market-text=sharp` vẽ nhãn ở 192 pixel nhưng giữ Canvas 3×; `?market-clarity=hidpi5` vẽ chữ ở 320 pixel và Canvas 5×.
- Ở mobile giả lập 375 px, DPR3, Canvas 5× raster **1725×2140**, vẫn hiển thị ở 345×428 CSS. So với 3×, khung hình có khoảng **2,78 lần** số pixel để vẽ. Đây là 5× trên từng chiều, không phải phép đo tốc độ. 5× chỉ bật thử ở chợ trên DPR ≥3 với ngưỡng 4.200.000 pixel; khi vượt thì lùi về 3×/2×/1× theo kích thước. Không thay đổi mặc định. Chữ in sẵn trong ảnh nguồn không được vẽ lại bằng cơ chế này.
- Kiểm thử local Chromium 3 PASS, 1 skip theo thiết kế: ba bản cùng camera, cùng fixture, nhãn giữ nguyên kích thước hiển thị và tăng pixel nguồn; 5× vẫn chạm đi và mở Tôn Mỹ, resize 375→390 px và viewport lớn lùi đúng mức. Build/typecheck/lint đạt. API cục bộ không chạy, hội thoại dùng fallback. Chưa đo FPS, pin hoặc bộ nhớ trên điện thoại thật; không bật 5× mặc định hoặc deploy. Ưu tiên so sánh 3× kèm chữ nét trên thiết bị trước khi cân nhắc bật 5×.

## Cấu hình đã chọn: Canvas 3× + chữ nổi 3×

Sau khi so sánh 3× với 5×, chọn `?market-clarity=hidpi3` cho bản thử Chợ. URL này tự bật chữ nét, không cần thêm tham số. 5× là kết quả lịch sử, không còn bật qua URL cũ; URL thử 5× nay mở cấu hình đã chọn. Khi màn hình vượt giới hạn, cả Canvas lẫn chữ theo mức được hạ; không bật ngoài bản thử và không deploy.

PASS: build/typecheck, scoped lint, 6 Node, 3 Chromium desktop/mobile (một ca touch bỏ qua trên desktop theo thiết kế), 1 WebKit Linux 375 px. Kiểm tra chữ nét 3×, cùng khung/camera, đổi kích thước, chạm nền, nói chuyện với Tôn Mỹ và tự lùi mức 2× khi khung quá lớn. Hội thoại dùng nội dung dự phòng do Worker local không chạy. Chưa đo hiệu năng hay kiểm trên iPhone thật.
