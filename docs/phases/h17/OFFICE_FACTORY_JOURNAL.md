# H17-B02 · Nhật ký văn phòng và nhà máy

Nhật ký Life Bắc Kinh đọc nhiệm vụ dời lịch sau khi gặp Lý Mai và ca kiểm tra nhãn với quản ca Lâm. Văn phòng hiện bước đọc lịch, chọn phòng hoặc báo lại; ca nhà máy hiện số thùng đã xem và bước tiếp theo, hoặc hướng dẫn xem lịch nếu đang ngoài ca. Sau khi hoàn thành, kết quả cập nhật ngay trên màn hình và vẫn còn lần sau tải lại. Bản ghi nhà máy tương lai hoặc hỏng được báo không đọc được, không ghi đè.

Nhật ký dùng nguồn lưu cũ, không tạo thành tích, tiền công, thời gian hoặc dữ liệu tiến độ mới. Tuyến văn phòng chưa có ràng buộc ca trong engine, nên nhật ký không tự khóa nhiệm vụ hoặc tạo ngày giả. Ca hiện tại và kết quả nhà máy dùng cùng bộ đọc bản lưu với gameplay. Travel, London và vai trò khác giữ nguyên.

## Kiểm thử

Hai ca Playwright mới trên mỗi cấu hình bắt đầu từ tiến độ dở dang hợp lệ, có bản ghi giả lập nghề khác để kiểm tra cách ly. Chúng mở lại đúng bước sau tải trang, hoàn thành bằng tương tác với NPC thật trong game, thấy nhật ký đổi trạng thái ngay khi đang mở, rồi tải lại và kiểm tra các bản lưu giữ nguyên. Các ca H14/H15 riêng thử từ điểm bắt đầu và có luồng đi qua cửa Đông Thành hai chiều.

Đây là kiểm thử cục bộ trên Chromium desktop và 375 px giả lập, không phải điện thoại thật hoặc production. Theo dõi phần chưa có trong [đối chiếu Phase H](../h/CAREER_COVERAGE.md).

Kết quả trên ứng viên tính từ `8a500ad`: build (gồm typecheck và kiểm tra nội dung), ESLint và Prettier theo phạm vi; 35 test Node; 12 ca Playwright Chromium (6 desktop, 6 mobile giả lập) gồm hồi quy H14, H15 và nhật ký bán lẻ H11. Không chạy lại full-main regression và không ghi nhận GitHub Actions PASS.
