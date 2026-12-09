# Lộ trình RPG00–RPG16

> **PAUSED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

> RPG tạm dừng để triển khai [UX00–UX09](../ux/MASTER_PLAN.md). Điểm nối: RPG06-B02, [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68), merge `f05c749d36f5f5505f68b046bfcf0d605719744a`. RPG06-B03 chưa triển khai, chỉ có nhánh. Không khởi động lại trước nghiệm thu UX.


Đây là các mốc có thể kiểm chứng, không phải tuyên bố hoàn thành. Tách sub-batch khi cần; tất cả nhánh đều từ main và PR về main.

| Pha | Phụ thuộc chính | Nghiệm thu |
| --- | --- | --- |
| RPG00 Audit | Main mới nhất | Chốt số liệu baseline, rủi ro, đường kiểm thử và checkpoint. |
| RPG01 Entity động | 00 | Đăng ký ID, spawn/despawn/move/update, ẩn hiện, thoại/cảm xúc và hiệu ứng có giảm chuyển động; đồng bộ sprite, bóng, depth, hit/collision/path, Nearby và snapshot. Thử spawn→move→click→despawn tại cùng cảnh, cả phối cảnh và isometric. |
| RPG02 Kho đồ | 01 | Định nghĩa/instance/stack, quyền sở hữu, pickup/drop/give/receive/transfer, mua/bán/dùng/kiểm tra, sổ ví chống số dư âm và thưởng trùng. UI chibi và migration. Nhặt đồ thật và giao cho NPC. |
| RPG03 Event bus & state | 01–02 | Event typed theo phiên/hành trình/bản đồ, lịch sử hữu hạn, cleanup/dedupe, snapshot world/player/learning, seed tái lập. Không phát mỗi frame. |
| RPG04 Engine luật/sự kiện | 03 | Nội dung versioned khai báo điều kiện, độ khó, trọng số, cooldown, nhánh/hậu quả và cleanup; Proposed → Validated → Scheduled → Running ↔ Waiting → Completed/Cancelled → Cleanup. Actions cho entity, âm/hiệu ứng, hội thoại, mục tiêu, gợi ý, đồ, quan hệ, cờ truyện và chờ input. Không thực thi mã từ dữ liệu; chặn loop, cổng bị khóa, mất NPC thiết yếu, thưởng kép và ngắt assessment. |
| RPG05 Nhiệm vụ thủ tục | 04 | 100 biến thể chơi được tại chợ, có seed, ràng buộc tương thích/ngữ pháp, mục tiêu tới được, hủy/tiếp tục và thưởng đúng một lần. |
| RPG06 Hành vi NPC | 01, 04 | Lịch, vai trò, nơi ở/làm việc, nhu cầu và ưu tiên; di chuyển/đợi/làm việc/mua sắm/nghỉ/tìm chỗ trú; phản hồi sự kiện, NPC thiết yếu có đường thay thế. |
| RPG07 Quan hệ/ký ức | 02, 04, 06 | Từ người lạ tới bạn đồng hành; fact hữu hạn, quà, lời hẹn, chào theo ngữ cảnh và nhiệm vụ tiếp nối. Không phạt vì vắng mặt. |
| RPG08 Thế giới sống | 04, 06–07 | Đồng hồ trong game, ngày/đêm, thời tiết, giờ cửa hàng, âm nền. Ba chuỗi xuất hiện từ các hệ thống phối hợp thay vì script khổng lồ. |
| RPG09 Chương trình học | 03, học liệu hiện có | Language → Journey → Curriculum → Chapter → Lesson → Objective. Khám phá tự do và tuyến học, 5–8 từ/bài gợi ý, học–luyện–áp dụng–đánh giá–ôn, một bài gắn NPC/địa điểm thật trong game. |
| RPG10 Đánh giá/mastery | 09 | Ngân hàng multi-modal, chọn seed, lượt làm, chấm theo kỹ năng, giải thích sau nộp, học lại; bằng chứng khách quan phân biệt self-rating, ngưỡng mặc định 80% có cấu hình; bảo toàn SRS. |
| RPG11 Director | 04, 06–10 | Kiểm tra điều kiện cứng rồi chấm độ hợp học/địa điểm/mới/quan hệ/truyện/seed (30/25/20/10/10/5 gợi ý). Có quyền không tạo sự kiện; tránh lặp/ngắt. Hai hồ sơ khác nhau sinh trải nghiệm phù hợp tại cùng nơi. |
| RPG12 Bí mật của 10 con dấu | 04, 07, 09–11 | Sổ tay tại PEK → 10 khu, mỗi chương mục tiêu học, thử thách, manh mối, thưởng; lựa chọn, hậu quả trễ, quay lại, cao trào/kết đa dạng. Tuyến chính không lệ thuộc may rủi. |
| RPG13 Thử thách ngôn ngữ | 10, 12 | Mỗi chương chính có thử thách thực hành, gợi ý tùy chọn, điểm hỗ trợ/độc lập, làm lại được, thưởng không dựa trên farm lỗi. |
| RPG14 Khám phá bí mật | 02, 07, 12–13 | Vật ẩn, địa điểm, nhiệm vụ, tem/huy hiệu, nhật ký khám phá, kỷ vật; có nội dung không lộ từ đầu. Không phần thưởng ngẫu nhiên trả phí. |
| RPG15 Mở rộng học liệu và thế giới | Lát cắt nghiệm thu | Mở rộng theo mục tiêu master, kiểm tra đa dạng thực chất, ngôn ngữ và hình ảnh. |
| RPG16 Chất lượng phát hành | 01–15 | Hồi quy, thiết bị thật khi có, truy cập, offline, Worker/D1, bộ nhớ/runtime, hiệu năng có đo và giới hạn minh bạch. Release production cần quyền riêng. |

Archetype RPG05: tìm đồ thất lạc, trả đồ nhặt được, thu gom, giao đồ, mua đúng yêu cầu, sửa đơn nhầm, xác minh chủ đồ, tìm người, hỏi và chỉ đường, giải mã, tìm địa điểm ẩn, hoàn thành hội thoại, giải đố, thử thách ngoại ngữ.

Cơ chế RPG15: đồ mất/nhặt được, đơn sai/giao nhầm, nhờ giúp, rơi đồ, thời tiết, khách lạc, chỉ sai đường, thiếu hàng, hiểu nhầm giá, lời mời kín, quà, lời nhắn ẩn, đổi đồ, hiểu nhầm NPC, lễ hội, săn kho báu, tái ngộ, thử thách ngôn ngữ. Ví dụ chuỗi: mưa → trú → rơi ví → trả ví → lời mời; hoặc lỗi số đếm → gợi ý mua hàng → đánh giá lại. Giới hạn số phản ứng dây chuyền và không buộc người chơi đăng nhập theo giờ thật.
