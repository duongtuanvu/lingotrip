# Kiểm thử bản sửa Service Worker cho Safari trên iPhone

## Phạm vi và cách chạy

Bộ kiểm thử dùng app đã build ở chế độ production và một máy chủ loopback cục bộ. Nó không truy cập website production, không dùng tài khoản thật, không giả lập hành vi Service Worker bằng API mock và không triển khai ứng dụng. Bài kiểm thử nằm ở `tests/e2e/ios-safari-service-worker.spec.ts`.

Trên máy Linux được Playwright hỗ trợ (CI dùng Ubuntu 24.04), chạy:

```bash
npm ci
npm run build
npx --no-install playwright install --with-deps chromium webkit
npx --no-install playwright test --config playwright.ios-safari-service-worker.config.ts
```

Lệnh cuối chạy cùng một bài trên Chromium và WebKit, mỗi lần dùng viewport cảm ứng giả lập 375×812. Máy chủ của bài kiểm thử tự chọn cổng loopback. Config không khởi động Vite hoặc kết nối server bên ngoài. Khi cần tách log, dùng `--project chromium-375` hoặc `--project webkit-375`. `--list` chỉ xác minh Playwright tìm được ca kiểm thử, không xác minh trình duyệt có thể khởi chạy hoặc bài đã đạt.

CI thêm một job riêng cho hai engine. Job Verify hiện tại vẫn giữ nguyên; bản sửa không bỏ qua lỗi WebKit hoặc dùng Chromium thay thế. Chromium local có thể nhận `CHROMIUM_BIN` nếu đã có binary tương thích. WebKit luôn dùng engine được khóa theo phiên bản Playwright của dự án.

## Điều cần có bằng chứng

- Mở app online trong cùng phiên để kích hoạt Service Worker thật, rồi kiểm tra mở app offline và trạng thái lưu.
- Tạo tình huống cache cũ chứa document redirect bằng Worker cũ trên fixture HTTP thật. Cập nhật bằng gói mới và xác minh chuyển đổi tự động trong cùng hồ sơ trình duyệt, không dùng xóa cache, unregister, cài lại, hay đổi hồ sơ để che lỗi.
- Xác minh trang sau chuyển đổi thuộc bản mới và mở lại offline; giữ log khi cập nhật, kích hoạt, reload hoặc kiểm tra offline thất bại.
- Lưu trace và ảnh lỗi của từng engine. Đánh dấu **UNVERIFIED** nếu máy không chạy được WebKit; không báo PASS dựa vào discovery hoặc bản Chromium.

## Giới hạn nền tảng

WebKit Linux với viewport iPhone giả lập giúp kiểm tra engine và Service Worker nhưng không thay Safari trên thiết bị thật. Máy cloud từng không tải được bundle WebKit r2215 hoàn chỉnh và không đủ GTK4/WPE. Không cài thay bằng WebKitGTK cũ, không coi ứng dụng khác là bằng chứng. Ghi kết quả WebKit và Safari/iPhone thật riêng. Chỉ báo PASS khi đã chạy trên đúng môi trường; nếu chưa có thiết bị, ghi UNVERIFIED cho iPhone thật.

## Kiểm tra hạ tầng của hotfix

- **PASS:** TypeScript kiểm tra config, Prettier và cấu trúc YAML, job Verify cũ không đổi.
- **PASS (discovery):** Playwright tìm được hai ca thật, mỗi ca chạy ở hai project (`chromium-375` và `webkit-375`), tổng bốn lượt. Hai ca bao gồm cài mới rồi tải lại offline, và cập nhật từ cache redirect cũ mà không xóa tiến độ.
- **UNVERIFIED (trong lượt kiểm tra hạ tầng):** Kết quả chạy WebKit Linux và Safari/iPhone thật. Không khởi chạy WebKit, không chạy lại GitHub Actions và không deploy. Kết quả runtime Chromium được ghi riêng khi chạy bài tích hợp.
