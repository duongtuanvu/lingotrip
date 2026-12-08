# Phát triển local

Node 24 và npm ci, apps/web và apps/worker dùng chung packages/core. Bản dev UI không cần Worker. Bản build tạo service worker cache asset có hash. CHROMIUM_BIN tùy chọn cho Playwright. Không dùng DB production cho test.
