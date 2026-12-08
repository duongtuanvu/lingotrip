# Cloudflare

- Worker: `lingotrip`.
- D1: `lingotrip`, binding `DB`, ID `8fcc676d-b4b0-481c-ab4b-d37eedae2e4d`.
- Static assets: `dist`, binding `ASSETS`. API `/api/*` chạy qua Worker.
- Giữ nguyên `workers_dev: false`, `preview_urls: false` và `ALLOW_EXPERIMENTAL_SYNC: false`. Cấu hình này chưa cấp URL công khai hoặc thêm tên miền.

Kiểm thử local: `npm run build`, `npm run db:local`, `npm run worker:local`. Script migration dùng binding `DB` và luôn có `--local`; không chạy migration trên D1 thật. `npx wrangler deploy --dry-run` chỉ kiểm tra gói build, không deploy. Không tạo R2/DNS, bật đồng bộ hoặc chạy migration từ xa nếu chưa có chỉ định riêng.
