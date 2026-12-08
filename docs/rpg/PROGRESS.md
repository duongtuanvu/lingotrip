# Tiến độ RPG

| Phase / batch | Trạng thái | Phụ thuộc | Nhánh | Kiểm thử / merge |
| --- | --- | --- | --- | --- |
| RPG00 / baseline | TESTING | Main mới nhất, hồi quy Cố Cung [PR #37](https://github.com/duongtuanvu/lingotrip/pull/37) cần CI xanh trước khi coi baseline sạch | `feature/rpg00-baseline-audit` | Audit source xong; xem [test](../phases/rpg00/TEST_REPORT.md), [CI baseline](https://github.com/duongtuanvu/lingotrip/actions/runs/48047331605) và trạng thái thực tế trên GitHub. Chưa xác nhận merge trong tài liệu này. |
| RPG01 / B01 | PLANNED | RPG00 đã merge, baseline xanh | `feature/rpg01-b01-entity-registry` | Chưa triển khai. |
| RPG01 / các batch còn lại đến RPG16 | NOT_STARTED | Theo [lộ trình](ROADMAP.md) | Tách từ main ở từng batch | Chưa triển khai. |

Các trạng thái: NOT_STARTED → PLANNED → IN_PROGRESS → TESTING → PR_OPEN → MERGED → COMPLETED; BLOCKED khi thiếu điều kiện. Links/commit sau khi PR tạo được cập nhật ở phần mô tả PR hoặc batch tiếp theo; không dùng SHA tự tham chiếu trong chính commit. Không coi 63 bài unit hay tài liệu là bằng chứng RPG01 đã hoạt động.

Đã làm: đối chiếu latest main, thống kê bản đồ, review các workspace, nhìn lại lỗi E2E và lên ranh giới engine. Còn lại: kiểm tra toàn bộ CI, ghi kết quả merge, bắt đầu lớp phủ động. Xem [điểm nối phiên](NEXT_ACTION.md).
