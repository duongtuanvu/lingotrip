# Kiến trúc hệ thống

Xem [audit](rpg/BASELINE_AUDIT.md) và [kiến trúc mục tiêu RPG](rpg/ARCHITECTURE.md). Cloudflare hiện không có R2 binding; gameplay không gọi AI; đồng bộ mặc định tắt. Sơ đồ nền tảng được giữ để tham chiếu.

Core không import React/Phaser, dùng dữ liệu Tiled đã validate. Phaser quản scene rồi phát trạng thái cho React HUD. IndexedDB và fallback local không phụ thuộc Worker. API đồng bộ P0 tắt mặc định; R2 cho asset lớn khi được cấp cấu hình.

```mermaid
flowchart LR
  V[React HUD] --> G[Phaser scene]
  G --> C[Core game]
  C --> M[Tiled JSON]
  V --> I[IndexedDB]
  V -. chưa bật sync .-> W[Hono Worker]
  W --> D[(D1)]
```
