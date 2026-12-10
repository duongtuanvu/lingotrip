# E1 · Công cụ chuẩn bị bản xem thử riêng
     
Đây là gói QA cho Lab độc lập, không chứa app chính, service worker, Worker/D1,
hồ sơ học hoặc khóa API. Không dùng ZIP như link duyệt. Chủ dự án cần được
chơi trên đúng bản có quyền truy cập riêng trước khi gửi yêu cầu Gate 1.

Từ repo root (sau khi cài dependencies theo lockfile):

1. `cd tools/visual-lab && node ../../node_modules/vite/bin/vite.js build --config vite.config.ts`.
2. `python review/test-package-preview.py`.
3. `python review/package-preview.py dist /path/to/lab-preview.zip`. Kiểm tra
   SHA-256 trong stdout; giải nén và chạy bằng máy chủ HTTP, không mở file
   HTML trực tiếp bằng `file://`.
4. Mở local Vite preview. Dùng `LAB_URL=http://127.0.0.1:4294/` và
   `node review/capture-hud-route.mjs /path/to/empty-evidence` để quay đúng
   đường đi thật; cần Playwright Chromium và FFmpeg. File kết quả không tự
   ghi lên Git và nhịp phim không phải FPS thiết bị.
5. Từ repo root, `node tools/visual-lab/review/bench.mjs . /path/to/results.json`
   lấy ba lượt mỗi profile. `report.py` đọc `results.json` nằm cạnh nó.
   Ghi nguồn ứng với đúng bản build; không lấy số từ phiên bản khác.

[Báo cáo đo sơ bộ](PERFORMANCE_REPORT.md) là phép đo local lấy mẫu của
bản #224, không phải nghiệm thu trên máy thật. [Bản nháp so sánh
A/B/C](OWNER_REVIEW_DRAFT.md) chưa phải yêu cầu phê duyệt. Mọi triển khai giữa
bản thử và sản phẩm công khai là hai việc riêng; không tự đẩy production hay
mở quyền công khai cho người ngoài.
