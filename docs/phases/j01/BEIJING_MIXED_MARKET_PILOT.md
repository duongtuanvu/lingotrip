# J01-B02C · Giỏ nhiều món trong bản thử Chợ Bắc Kinh

Chỉ mở bằng `?life=walk&destination=china&life-market-food=mixed-preview`. Bản thử chuối cũ dùng `life-market-food=preview`; chế độ chơi mặc định và Travel không đổi.

- Đến sạp rau củ chọn cà chua theo quả; đến sạp gạo chọn gạo chưa nấu theo gram, từng bước đúng 100 g. Chuối ở sạp trái cây vẫn chọn theo quả. Mỗi sạp hiển thị từ tiếng Trung, pinyin và câu hướng dẫn tiếng Việt.
- Có thể sửa hoặc bỏ một món tại sạp của món đó; nếu giỏ thay đổi sau khi cân hoặc đóng gói thì phải làm lại các bước đó. Đóng bảng không đồng nghĩa hủy giỏ. Chỉ xác nhận tại Tôn Mỹ sau khi đi tới cân và bàn đóng gói.
- Ví dụ trong game: hai quả cà chua và 500 g gạo, tổng 760 g trên cân mô phỏng, giá ¥7,00. Chỉ có một lần trừ tiền và ghi cùng khóa với G09. Nếu giỏ chỉ có chuối thì dùng mã và quy tắc v1; biên nhận cũ vẫn đọc được.
- Tải lại không tự đặt hàng. Gặp lại Tôn Mỹ để đọc biên nhận thực tế. Công việc logistics vẫn có cửa riêng khi mua sắm và công việc cùng dùng một vật thể.

Cà chua, chuối và gạo là phạm vi bản thử. Chưa nghiệm thu toàn bộ J01, chưa có bằng chứng thiết bị thật và không deploy.

## Kết quả kiểm thử

- 38 Node cho giỏ, từ vựng/sạp, báo giá, kho, ví và lịch sử; build, typecheck, lint và format.
- 8 Chromium desktop/375 px: bốn lượt giỏ hỗn hợp (mua/tải lại và đóng/hủy trên mỗi cấu hình), bốn lượt hồi quy mua chuối và logistics. Đã dùng cửa hàng, cân, bàn đóng gói và người bán thật, không đưa người chơi qua các điểm bằng sửa dữ liệu giữa bài.
- Giỏ mẫu trừ 700 fen đúng một lần, hết đúng số dư mẫu; không đổi giao dịch G09 hoặc Travel. Lượt đóng/hủy không cấp tồn và không ghi thêm.
- [Xác nhận desktop](mixed-before-purchase-desktop.webp), [xác nhận 375 px](mixed-before-purchase-mobile.webp), [biên nhận desktop](mixed-historical-receipt-desktop.webp), [biên nhận 375 px](mixed-historical-receipt-mobile.webp).

[Đối chiếu danh mục cho B03](B03_CATALOG_AUDIT.md) xác minh tỏi là bước tiếp theo có vật thể nhận diện được. Thịt và trứng cần vật thể/ngôn ngữ riêng, không tính tên trên bảng món ăn là hàng đã bán được.
