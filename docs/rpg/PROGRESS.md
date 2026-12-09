# Tiến độ RPG

> **PAUSED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

> RPG tạm dừng để triển khai [UX00–UX09](../ux/MASTER_PLAN.md). Điểm nối: RPG06-B02, [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68), merge `f05c749d36f5f5505f68b046bfcf0d605719744a`. RPG06-B03 chưa triển khai, chỉ có nhánh. Không khởi động lại trước nghiệm thu UX.


| Phase / batch | Trạng thái | Phụ thuộc | Nhánh | Kiểm thử / merge |
| --- | --- | --- | --- | --- |
| RPG00 / baseline | MERGED | Main mới nhất, hồi quy Cố Cung [PR #37](https://github.com/duongtuanvu/lingotrip/pull/37) cần CI xanh trước khi coi baseline sạch | `feature/rpg00-baseline-audit` | [PR #38](https://github.com/duongtuanvu/lingotrip/pull/38) · commit audit `e9e6c3d`; xem [test](../phases/rpg00/TEST_REPORT.md), [CI baseline](https://github.com/duongtuanvu/lingotrip/actions/runs/48047331605) và trạng thái thực tế trên GitHub. Đã vào main tại `d206e24`; xem [bản merge](https://github.com/duongtuanvu/lingotrip/commit/d206e243f755a6787625cbf6c7876f661adf7f3f). |
| RPG01 / B01 | MERGED | RPG00 đã merge, baseline xanh | `feature/rpg01-b01-entity-registry` | [PR #39](https://github.com/duongtuanvu/lingotrip/pull/39), head `1ca8037`, merge `2059c22`; xem [batch](../phases/rpg01/PROGRESS.md). |
| RPG01 / B02 | MERGED | RPG01-B01 đã vào main | `feature/rpg01-b02-phaser-entities` | [PR #40](https://github.com/duongtuanvu/lingotrip/pull/40), merge `fe2b2e6`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48075950379). |
| RPG02 / B01 | MERGED | RPG01 đã merge | `feature/rpg02-b01-inventory-core` | [PR #41](https://github.com/duongtuanvu/lingotrip/pull/41), merge `dae135f`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48078803000). |
| RPG02 / B02 | MERGED | RPG02-B01 đã merge | `feature/rpg02-b02-inventory-pickup-ui` | [PR #42](https://github.com/duongtuanvu/lingotrip/pull/42), merge `9ecdd0a`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48081750757). |
| RPG03 / B01 | MERGED | RPG02 pilot đã merge | `feature/rpg03-b01-typed-event-bus` | [PR #43](https://github.com/duongtuanvu/lingotrip/pull/43), merge `8c1b55a`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48084642377). |
| RPG03 / B02 | MERGED | RPG03-B01 đã merge | `feature/rpg03-b02-gameplay-event-bridges` | [PR #44](https://github.com/duongtuanvu/lingotrip/pull/44), merge `ad71ace`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48089339930). |
| RPG04 / B01 | MERGED | RPG03 đã merge | `feature/rpg04-b01-event-runtime` | [PR #45](https://github.com/duongtuanvu/lingotrip/pull/45), merge `e0d498d`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48092855762). |
| RPG04 / B02 | MERGED | RPG04-B01 đã merge | `feature/rpg04-b02-market-event-adapter` | [PR #46](https://github.com/duongtuanvu/lingotrip/pull/46), merge `8b59a9d`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48096838941). |
| RPG05 / B01 | MERGED | RPG04 pilot đã merge | `feature/rpg05-b01-quest-archetypes` | [PR #47](https://github.com/duongtuanvu/lingotrip/pull/47), merge `3855a8f`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48100201066). |
| RPG05 / B02 | MERGED | RPG05-B01 đã merge | `feature/rpg05-b02-market-quest-content` | [PR #48](https://github.com/duongtuanvu/lingotrip/pull/48), merge `1385c86`, local PASS; Actions không chạy do giới hạn billing theo xác nhận của người dùng. |
| RPG05 / B03 | MERGED | RPG05-B02 đã merge | `feature/rpg05-b03-market-quest-mechanisms` | [PR #49](https://github.com/duongtuanvu/lingotrip/pull/49), merge `bc0153a`, local PASS. |
| RPG05 / B04 | MERGED | RPG05-B03 đã merge | `feature/rpg05-b04-market-conversation-quest` | [PR #50](https://github.com/duongtuanvu/lingotrip/pull/50), merge `e478f97`, local PASS. |
| RPG05 / B05 | MERGED | RPG05-B04 đã merge | `feature/rpg05-b05-market-purchase-quest` | [PR #51](https://github.com/duongtuanvu/lingotrip/pull/51), merge `8f4296c`, local PASS. |
| RPG05 / B06 | MERGED | RPG05-B05 đã merge | `feature/rpg05-b06-verified-exercise-quest` | [PR #52](https://github.com/duongtuanvu/lingotrip/pull/52), merge `56ac81f`, local PASS. |
| RPG05 / B07 | MERGED | RPG05-B06 đã merge | `feature/rpg05-b07-find-person-quests` | [PR #53](https://github.com/duongtuanvu/lingotrip/pull/53), merge `5f81886`, local PASS. |
| RPG05 / B08 | MERGED | RPG05-B07 đã merge | `feature/rpg05-b08-delivery-quests` | [PR #54](https://github.com/duongtuanvu/lingotrip/pull/54), merge `df028ea`, 106 unit / 60 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B09 | MERGED | RPG05-B08 đã merge | `feature/rpg05-b09-delivery-resume` | [PR #55](https://github.com/duongtuanvu/lingotrip/pull/55), merge `1ca620c`, 106 unit / 60 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B10 | MERGED | RPG05-B09 đã merge | `feature/rpg05-b10-collect-items` | [PR #56](https://github.com/duongtuanvu/lingotrip/pull/56), merge `745ec92`, 107 unit / 62 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B11 | MERGED | RPG05-B10 đã merge | `feature/rpg05-b11-order-correction` | [PR #57](https://github.com/duongtuanvu/lingotrip/pull/57), merge `bfb6e96`, 108 unit / 64 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B12 | MERGED | RPG05-B11 đã merge | `feature/rpg05-b12-decode-clue` | [PR #58](https://github.com/duongtuanvu/lingotrip/pull/58), merge `2384da8`, 109 unit / 66 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B13 | MERGED | RPG05-B12 đã merge | `feature/rpg05-b13-mistaken-ownership` | [PR #59](https://github.com/duongtuanvu/lingotrip/pull/59), merge `ba95380`, 110 unit / 68 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B14 | MERGED | RPG05-B13 đã merge | `feature/rpg05-b14-guide-to-station` | [PR #60](https://github.com/duongtuanvu/lingotrip/pull/60), merge `b271327`, 111 unit / 70 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B15 | MERGED | RPG05-B14 đã merge | `feature/rpg05-b15-quest-catalog-coverage` | [PR #61](https://github.com/duongtuanvu/lingotrip/pull/61), merge `70c8fef`, 114 unit / 70 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B16 | MERGED | RPG05-B15 đã merge | `feature/rpg05-b16-market-task-expansion` | [PR #62](https://github.com/duongtuanvu/lingotrip/pull/62), merge `c41043b`, 115 unit / 72 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B17 | MERGED | RPG05-B16 đã merge | `feature/rpg05-b17-100-market-order-variants` | [PR #63](https://github.com/duongtuanvu/lingotrip/pull/63), merge `0f906cf`; 135 biến thể qua ma trận, 116 unit / 74 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B18 | MERGED | RPG05-B17 đã merge | `feature/rpg05-b18-market-event-diversity` | [PR #64](https://github.com/duongtuanvu/lingotrip/pull/64), merge `524cafd`, 117 unit / 76 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B19 | MERGED | RPG05-B18 đã merge | `feature/rpg05-b19-dropped-delivery-slip` | [PR #65](https://github.com/duongtuanvu/lingotrip/pull/65), merge `dcc6a5d`, 118 unit / 78 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG05 / B20 | MERGED | RPG05-B19 đã merge | `feature/rpg05-b20-market-event-chains` | [PR #66](https://github.com/duongtuanvu/lingotrip/pull/66), merge `94b5fab`, 10 tình huống và 3 chuỗi; 120 unit / 86 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG06 / B01 | MERGED | RPG05-B20 đã merge; dừng mở rộng sự kiện theo yêu cầu | `feature/rpg06-b01-scheduled-market-attendant` | [PR #67](https://github.com/duongtuanvu/lingotrip/pull/67), merge `3f679a5`: 123 unit / 88 Playwright / 124 Worker Playwright, D1 local đạt. |
| RPG06 / B02 | MERGED | RPG06-B01 đã merge | `feature/rpg06-b02-persistent-npc-schedules` | [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68), merge `f05c749`: 125 unit / 90 Playwright / 124 Worker Playwright và D1 local đạt. |
| RPG06 / B03 | PLANNED | RPG06-B02 đã merge | `feature/rpg06-b03-npc-roster-and-accessibility` | Thêm lịch cho NPC khác, kiểm bảo đảm NPC nhiệm vụ chính luôn gặp được. |
| RPG05 / các batch sau đến RPG16 | NOT_STARTED | Theo [lộ trình](ROADMAP.md) | Tách từ main ở từng batch | Chưa triển khai. |

Các trạng thái: NOT_STARTED → PLANNED → IN_PROGRESS → TESTING → PR_OPEN → MERGED → COMPLETED; BLOCKED khi thiếu điều kiện. Links/commit sau khi PR tạo được cập nhật ở phần mô tả PR hoặc batch tiếp theo; không dùng SHA tự tham chiếu trong chính commit. Không coi 63 bài unit hay tài liệu là bằng chứng RPG01 đã hoạt động.

Đã làm: đối chiếu latest main, thống kê bản đồ, review các workspace, nhìn lại lỗi E2E và lên ranh giới engine. Tiếp theo: xác minh NPC học theo lịch trong game, rồi mở rộng điều phối hành vi và bảo đảm NPC cốt truyện luôn truy cập được. Xem [điểm nối phiên](NEXT_ACTION.md).
