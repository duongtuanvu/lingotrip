# H02 · Mang gói hàng từ bàn đóng gói về Tôn Mỹ

Sau khi chọn nhãn muối đúng, nhân vật Life mang một gói giấy kraft nhỏ có đai và nhãn **盐**. Gói hàng đi cùng nhân vật và không thay cho giao dịch hoặc vật phẩm trong túi. Chọn sai không hiện gói; tải lại giữa ca khôi phục gói; bàn giao hay chờ qua 12:00 làm gói biến mất. Đây là hình gói hàng gắn vào nhân vật, chưa phải atlas hoạt ảnh tay riêng.

Dùng cùng trạng thái H01 làm nguồn duy nhất. Chỉ kiểm tra lại bản lưu khi nhận thao tác, đổi cảnh/giờ hoặc có thay đổi từ tab khác; lúc vẽ không đọc localStorage. Không tạo save, điểm, tiền hay dữ liệu mới. Chế độ Travel vẫn không có lớp gói hàng Life.

Đã quan sát ảnh game local 375 px có gói dựa vào vị trí nhân vật cạnh Bàn đóng gói.

Build, TypeScript và ESLint phạm vi đạt; 6 Chromium desktop/375 và 2 WebKit Linux 375 đạt. Bài kiểm thử xác nhận gói xuất hiện sau đáp án đúng, khôi phục sau reload, biến mất khi bàn giao và 11:45 → 12:00 giờ game. Không kiểm thiết bị thật hoặc production.
