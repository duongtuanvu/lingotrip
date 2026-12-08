# Phát triển local

Node 24 và npm ci, apps/web và apps/worker dùng chung packages/core. Chạy `npm run build` rồi `npm run worker:local` để dùng game và API thật ở localhost:8787; khi phát triển UI, `npm run dev` proxy /api sang Worker đó. Bản build tạo service worker cache asset có hash. CHROMIUM_BIN tùy chọn cho Playwright. Không dùng DB production cho test.
