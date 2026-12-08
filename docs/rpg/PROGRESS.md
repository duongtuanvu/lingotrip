# Tiến độ RPG

| Phase / batch | Trạng thái | Phụ thuộc | Nhánh | Kiểm thử / merge |
| --- | --- | --- | --- | --- |
| RPG00 / baseline | MERGED | Main mới nhất, hồi quy Cố Cung [PR #37](https://github.com/duongtuanvu/lingotrip/pull/37) cần CI xanh trước khi coi baseline sạch | `feature/rpg00-baseline-audit` | [PR #38](https://github.com/duongtuanvu/lingotrip/pull/38) · commit audit `e9e6c3d`; xem [test](../phases/rpg00/TEST_REPORT.md), [CI baseline](https://github.com/duongtuanvu/lingotrip/actions/runs/48047331605) và trạng thái thực tế trên GitHub. Đã vào main tại `d206e24`; xem [bản merge](https://github.com/duongtuanvu/lingotrip/commit/d206e243f755a6787625cbf6c7876f661adf7f3f). |
| RPG01 / B01 | PR_OPEN | RPG00 đã merge, baseline xanh | `feature/rpg01-b01-entity-registry` | Model và unit test; xem [batch](../phases/rpg01/PROGRESS.md). |
| RPG01 / các batch còn lại đến RPG16 | NOT_STARTED | Theo [lộ trình](ROADMAP.md) | Tách từ main ở từng batch | Chưa triển khai. |

Các trạng thái: NOT_STARTED → PLANNED → IN_PROGRESS → TESTING → PR_OPEN → MERGED → COMPLETED; BLOCKED khi thiếu điều kiện. Links/commit sau khi PR tạo được cập nhật ở phần mô tả PR hoặc batch tiếp theo; không dùng SHA tự tham chiếu trong chính commit. Không coi 63 bài unit hay tài liệu là bằng chứng RPG01 đã hoạt động.

Đã làm: đối chiếu latest main, thống kê bản đồ, review các workspace, nhìn lại lỗi E2E và lên ranh giới engine. Tiếp theo: đưa model qua CI, xác minh merge rồi nối lớp phủ vào Phaser. Xem [điểm nối phiên](NEXT_ACTION.md).
