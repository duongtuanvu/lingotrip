# J05-B06A · Quán ăn tối Đông Ngõ

Trong Life Bắc Kinh bật `life-bistro=preview`. Đến đầu đông của ngõ Hutong để vào cửa có đèn vàng. Nội thất có nhân viên Từ An, bàn chung và ghế đối diện, quầy trà và cửa quay lại ngõ. Đây là bản đồ riêng với café và nhà hàng hiện có; cả hai lối có thể được bật cùng lúc mà không khóa tuyến cũ. Tư liệu nhân vật đóng gói với game.

Có thể đi từ cửa đến nhân viên, tải lại đúng chỗ và ra đúng trước cửa quán. Nếu tắt bản thử khi đang lưu trong quán, hồ sơ trở về Hutong và vẫn lưu vị trí được. Không có gọi món, thay đồng hồ, tính tiền hay rượu bia trong batch này. Dịch vụ không cồn và biên lai Life riêng thuộc B06B. Chưa triển khai production hoặc thử thiết bị thật.

## Kiểm thử

Build/TypeScript, ESLint, Prettier; 9 Node kiểm tra đường đi các quán. 6 Chromium desktop/375 px mật độ 3× và 1 WPE Linux 375 px: mở cửa trong cảnh, đi tới Từ An, tải lại, ra đúng cửa, hai bản thử café và Đông Ngõ cùng hoạt động, bỏ cờ vẫn tiếp tục lưu được. Điều chỉnh camera bistro trên mobile để nhìn thấy lối và nhân viên từ cửa.

[Ảnh gameplay mobile 375 px](east-hutong-bistro-mobile.webp).

## J05-B06B1 · Quy tắc phục vụ

Café và Đông Ngõ chia sẻ quy tắc đổi trạng thái, nhưng chỉ đọc lượt và biên lai đúng nơi phục vụ. Đông Ngõ có hồng trà nóng (8 CNY) và sữa đậu nành ấm (10 CNY), nhận đơn mới từ 18:00 đến trước 22:00. Giờ đóng không làm đổi trạng thái lượt đang phục vụ. Café giữ nguyên định dạng dữ liệu, menu và khung giờ cũ. Chưa nối ví hoặc cảnh ở B06B1.

Kiểm thử cục bộ: 67 Node (Đông Ngõ, café và nhà hàng), TypeScript, ESLint, Prettier. Đây là xác minh quy tắc, không phải bằng chứng đặt và trả tiền trong cảnh.

## J05-B06B2 · Chơi trọn lượt ở Đông Ngõ

Trong bản thử Life Bắc Kinh (`life-bistro=preview&life-clock=preview`), vào cửa có đèn vàng ở đầu đông ngõ Hutong. Gặp Từ An để gọi hồng trà nóng (8 CNY) hoặc sữa đậu nành ấm (10 CNY). Từ An chỉ nhận đơn mới từ 18:00 đến trước 22:00 theo giờ trong game. Bạn có thể không gọi. Ly xuất hiện ở quầy trà, được mang đến bàn và để lại trên bàn sau khi uống. Quay lại Từ An để xin hóa đơn, kiểm tra giá và thanh toán bằng ví Life. Đây là đồ uống không cồn; không mua bán hay thanh toán ngoài game.

Lượt đã gọi tiếp tục được phục vụ khi hết giờ. Hóa đơn gắn với đúng lượt và địa điểm, chỉ trừ một lần; khi tải lại, biên lai của lượt còn lưu không thể thanh toán lần nữa. Ví Life vẫn là ví duy nhất cho cả hành trình. Không đổi dữ liệu café, nhà hàng, Travel hoặc London. Không cài thêm hạ tầng hoặc triển khai production.

Trên trình duyệt phát hiện đường tới bàn đúng nhưng khâu mở tương tác vẫn kiểm khoảng cách legacy tới tâm bàn. Đã sửa để dùng vị trí đứng cạnh bàn do bản đồ định nghĩa, không cho xuyên đồ đạc hay nới điều kiện ghi dữ liệu.

Kiểm thử sau sửa: 75 Node; build, TypeScript, ESLint và Prettier; 20 Chromium desktop/375 px cho cả quán và café cũ; thêm 1 luồng hoàn chỉnh trên Chromium 375 px DPR 3; 3 Playwright WPE WebKit Linux 375 px. Ca tích hợp gọi lúc 21:50, uống và trả đúng 8 CNY lúc 22:05, ví từ 65 xuống 57 CNY, tải lại không trả lần hai và ra đúng cửa. Không nhận đơn mới lúc 17:59 hoặc 22:00. Các thiết bị mobile là giả lập; không có nghiệm thu iPhone thật.

[Ảnh chơi tại bàn trên mobile](east-hutong-bistro-at-table-mobile.webp) · [Biên lai sau khi tải lại](east-hutong-bistro-paid-mobile.webp).
