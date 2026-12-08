# Kiểm thử nền RPG00

- GitHub Actions của main `1d69526`, [run 48047331605](https://github.com/duongtuanvu/lingotrip/actions/runs/48047331605): npm ci, lint, format, validate, unit, build, audit nội dung, SQLite D1 local và Worker integration PASS.
- Cùng run: Chromium Vite 41 PASS, 1 FAIL trên Cố Cung mobile do thao tác theo tỷ lệ canvas mở hộp thoại trước khi đến bước mở Khám phá. Worker Playwright bị skip do bước trước thất bại, không coi là PASS.
- Kiểm chứng số bản đồ, entity theo kind, tuyến nhiệm vụ và hội thoại bằng cách đọc module thực tế. Kết quả ở [baseline](../../rpg/BASELINE_AUDIT.md). PR #37 theo dõi test Cố Cung; không tắt bài kiểm thử.
- Bản sửa độc lập cho Cố Cung: main `1d69526` + đúng blob test của commit `a39bc13`: 63 unit, lint, format, validate, build, 42 Playwright và 122 Worker Playwright local PASS. Đây là Chromium desktop và mobile giả lập, không phải thiết bị thật. Xem [CI của bản sửa](https://github.com/duongtuanvu/lingotrip/actions/runs/48071078847).
- Liên kết Markdown tương đối: 16 tài liệu kiểm, 0 link thiếu.
- Điện thoại thật, hệ thống production và mức tải thực tế: UNVERIFIED. Không deploy.
