# Audit chuyển hướng 00/A · ACTIVE

Nguồn gốc: main PR #201, `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e`, tree `e3a50b0f21ce5b9ece3c8e8939e85503c3e7720d`. Đối chiếu 1.086 blob Git, không có PR mở. Nhánh UX09-B40/B41 đã được tích hợp; nhánh RPG06-B03 vẫn ở checkpoint #68, không phải batch đang chạy. Không có AGENTS.md, ACTION.md hoặc PLAN.md gốc ở tree đã kiểm.

| Khu tài liệu | Trạng thái | Cách đọc |
|---|---|---|
| README gốc | ACTIVE | Giới thiệu định hướng và phân biệt đã có / roadmap. |
| ROADMAP/PROGRESS gốc; RPG, UX, POLISH và Language plan/checkpoint | SUPERSEDED hoặc PAUSED | Giữ các mốc, không theo chỉ dẫn batch cũ. |
| docs/phases | ARCHIVED theo đợt | Các kết quả gắn với SHA và môi trường của từng đợt; không lấy dữ liệu cũ thay nghiệm thu mới. |
| Architecture, testing, deployment, map/asset guides | ACTIVE làm tham chiếu | Source, CI và cấu hình thực tế ưu tiên hơn lời mô tả lịch sử. |

Xung đột đã xác định: POLISH còn bảo giữ preview opt-in và WebKit chưa khởi động; checkpoint UX mới ghi 14 layout mặc định cộng phòng khách sạn và khoang tàu, đủ 16 layout hoạt động. WebKit Linux đã qua offline origin-down và hành trình sân bay ở #200/#201, không phải iPhone. README và root Roadmap trước đây chỉ dùng định hướng khám phá/RPG. Worker/D1/PWA vẫn giữ nguyên; không suy trạng thái production từ nhánh main.

Baseline cũ `8669e2b`: 233 Node, 592 Chromium, sáu intentional skips, và ba migration D1 local. Lần lặp `fba3580` đã hủy. RC mới ghi riêng kết quả từng bước; không tự chuyển PASS. Repo paths để đối chiếu: `apps/web`, `apps/worker`, `packages/core`, `migrations`, `.github/workflows`, `scripts/build-offline.mjs`, `tests/e2e`, `tests/worker-e2e`.
