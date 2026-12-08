# P0: Kiểm thử thực tế

- TypeScript strict, Vite build, ESLint, kiểm tra nội dung Tiled: PASS.
- Unit: phép chiếu, va chạm lớn và biên, tìm đường, cấu hình Tiled, hồ sơ lỗi: 5/5 PASS.
- Browser thật Chromium headless: desktop 1280×720 và touch mô phỏng 375×812. Hai cảnh, NPC, đổi cảnh, tải lại, hồ sơ/thiết lập, di chuyển và offline sau cache. 10/10 PASS trên đường kiểm thử P0. Không phải Safari hay iPhone/Android vật lý.
- Ảnh được chụp từ luồng test; xem thư mục SCREENSHOTS.
- Cloudflare remote không được cấu hình hoặc thay đổi. UUID trong config là sentinel local.

- Migration D1 local và Worker/D1 qua Miniflare: PASS. Hai phiên cách ly, Origin sai bị chặn, lỗi ghi cạnh tranh 409, payload quá lớn 413, xóa phiên, khoanh trạng thái. CLI Wrangler dev gặp hạn chế đọc interface trên máy cloud; do đó test API dùng workerd/Miniflare với Worker bundle thật. Dry-run PASS, không deploy.
- CI đầu chạy install/build/lint/unit/D1 thành công, kể cả npm audit lúc cài (0 advisory). Step cài Chromium không chạy do ubuntu-latest chuyển sang 26.04 không được Playwright 1.56 hỗ trợ. Đã pin runner 24.04; [CI #5 trên commit 442afd1](https://github.com/duongtuanvu/lingotrip/actions/runs/47974055599) đã PASS toàn bộ, gồm 10 ca Chromium.
