# Kiến trúc RPG

Các phần dưới đây là thiết kế, trừ hệ thống được xác nhận trong [audit](BASELINE_AUDIT.md).

- **World Engine** giữ bản đồ Tiled chỉ đọc; lớp phủ động chứa entity riêng của hành trình/bản đồ. ID tĩnh và ID động có namespace khác nhau. Snapshot có phiên bản, lưu dữ liệu thuần, không chứa đối tượng Phaser hay callback.
- **Dynamic World Runtime** là adapter Phaser cho sprite, bóng, marker, depth, hit test, va chạm và navigation. Cả nhấp/chạm và Nearby đọc cùng một registry có hiệu lực; khi target bị xóa/di chuyển, hủy hoặc tìm lại đường thay vì giữ tham chiếu cũ. Lớp model không import Phaser/React.
- **NPC Engine** chọn trạng thái hữu hạn từ lịch và sự kiện. Điều kiện story override để NPC thiết yếu không mất. Quan hệ ghi fact theo ID và phiên bản, không lưu transcript.
- **Event bus/engine** phát sự kiện miền khi trạng thái đổi; scope journey/world/session; handler có cleanup, giới hạn lịch sử, dùng action union không chứa mã chạy tùy ý. Chặn reward trùng bằng transaction ID bền và giới hạn chuỗi kích hoạt.
- **Quest, Story và Inventory** đọc điều kiện và ghi transaction; không tự gọi renderer. Cờ truyện và giao dịch item là bằng chứng cho bước học/thưởng. Nhánh chính có tuyến xác định, sự kiện tùy chọn có thể bỏ qua.
- **Learning Engine** tái dùng pack, revision, accepted variants, SRS và bộ máy hội thoại. Dùng bằng chứng assessment để cập nhật mastery, không coi mở thẻ là đã biết.
- **Director** chỉ chọn từ nội dung hợp lệ và có tư cách trước khi tính điểm. Dùng seed và input đã ghi lại; kết quả có thể là không có sự kiện. UI đặt cờ bận khi đánh giá, đối thoại hoặc đang chuyển cảnh.
- **Lưu**: giữ nguyên khóa đã phát hành. Bổ sung store/version khi có migration test, key theo experience (và world khi cần); khôi phục dữ liệu cũ/không hợp lệ có fallback. Không đồng bộ RPG lên Worker khi chưa được phép.
- **Phân phối**: Worker/D1 và manifest hiện có giữ vai trò phát hành nội dung; không dùng D1 làm ticking game state. Offline có gói nội dung cố định; tránh đưa asset lớn vào precache mà không đo dung lượng.
