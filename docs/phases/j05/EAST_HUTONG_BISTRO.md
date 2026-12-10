# J05-B06A · Quán ăn tối Đông Ngõ

Trong Life Bắc Kinh bật `life-bistro=preview`. Đến đầu đông của ngõ Hutong để vào cửa có đèn vàng. Nội thất có nhân viên Từ An, bàn chung và ghế đối diện, quầy trà và cửa quay lại ngõ. Đây là bản đồ riêng với café và nhà hàng hiện có; cả hai lối có thể được bật cùng lúc mà không khóa tuyến cũ. Tư liệu nhân vật đóng gói với game.

Có thể đi từ cửa đến nhân viên, tải lại đúng chỗ và ra đúng trước cửa quán. Nếu tắt bản thử khi đang lưu trong quán, hồ sơ trở về Hutong và vẫn lưu vị trí được. Không có gọi món, thay đồng hồ, tính tiền hay rượu bia trong batch này. Dịch vụ không cồn và biên lai Life riêng thuộc B06B. Chưa triển khai production hoặc thử thiết bị thật.

## Kiểm thử

Build/TypeScript, ESLint, Prettier; 9 Node kiểm tra đường đi các quán. 6 Chromium desktop/375 px mật độ 3× và 1 WPE Linux 375 px: mở cửa trong cảnh, đi tới Từ An, tải lại, ra đúng cửa, hai bản thử café và Đông Ngõ cùng hoạt động, bỏ cờ vẫn tiếp tục lưu được. Điều chỉnh camera bistro trên mobile để nhìn thấy lối và nhân viên từ cửa.

[Ảnh gameplay mobile 375 px](east-hutong-bistro-mobile.webp).
