# Cloudflare

wrangler.jsonc chỉ local: DB all-zero sentinel, workers.dev/preview tắt, sync OFF. Dùng npm run build, npm run db:local, npm run worker:local. Dry-run không tạo tài nguyên. Khi được phép, dùng env staging với D1 thật và quyền riêng, đặt CSP/rate limit/backup, review lại trước khi tạo R2/DNS/cấu hình production.
