# J10-B02 · Đổi mục tiêu mà không mất tiến độ

Trong **Kế hoạch cuộc sống** của bản thử Bắc Kinh, người chơi có thể chọn **Đổi mục tiêu**, đọc lại lựa chọn rồi bấm **Lưu mục tiêu** hoặc **Hủy đổi mục tiêu**. Chỉ đổi thứ tự và lời gợi ý của kế hoạch. Nghề, vị trí, cảnh đang chơi, thời gian, ví và cột mốc đã hoàn thành không đổi. Chưa có tính năng chuyển nghề trong bảng này.

Dùng cùng hồ sơ và khóa lưu của Studio. Đổi mục tiêu kiểm tra phiên bản hồ sơ và bảng còn mở ở thời điểm ghi. Chọn lại mục tiêu cũ không phát sinh bản ghi; bản sửa cũ không ghi đè thông tin mới của một tab khác. Không ghi gì khi chỉ mở, hủy hoặc xem. Bản đã lưu đọc lại được khi tải trang. Không đồng bộ ngoài thiết bị hay thêm phụ thuộc mới.

## Kiểm thử

18 Node theo phạm vi, gồm 4 ca dành riêng cho khóa, bản sửa cũ, hủy và giữ dữ liệu. Build/TypeScript, ESLint và Prettier đạt. 4 Chromium (desktop và 375 px), 2 WPE WebKit Linux 375 px. Kiểm tra cả chọn-hủy, đổi thật một phiên bản, cùng nút canvas và vị trí, cột mốc Office giữ qua tải lại, và dùng một tab Studio thật để đổi tên trong khi tab cũ đang sửa mục tiêu. Ca này dựng sẵn kết quả H14 để kiểm tra bảo toàn dữ liệu; [J10-B01](PROFILE_STORY_PLAN.md) kiểm chứng thao tác H14 thật, không lặp lại.

[Ảnh Chromium 375 px sau khi đổi mục tiêu](change-goal-mobile.webp). Chưa xác minh điện thoại thật; không deploy, không công bố CI PASS.
