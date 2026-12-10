# J01-B03G · Mua trứng và thịt tại chợ Bắc Kinh

Vào Life Bắc Kinh với `?life=walk&destination=china&life-market-food=mixed-preview`. Bấm khay trứng để chọn số quả; bấm tủ thịt để chọn số khay 300 g. Hai quầy có câu mẫu tiếng Trung, pinyin và lời giải nghĩa tiếng Việt. Khi mang giỏ tới cân, người chơi có thể kiểm tra trọng lượng mô phỏng, sau đó đóng gói và đến gặp Tôn Mỹ. Chỉ nút xác nhận mới ghi giao dịch. Thay số lượng sau khi cân sẽ yêu cầu cân và đóng gói lại.

Ca chuẩn: 2 quả trứng và 1 khay thịt gà cho 410 g trên cân mô phỏng. Ví trừ đúng ¥14,00, còn ¥6,00 với số dư thử ¥20,00; tải lại tại quầy vẫn xem được biên nhận và không trừ thêm tiền.

## Phạm vi nghiệm thu J01

Build, typecheck, lint và format theo phạm vi; 58 Node, 10 Chromium desktop/375 px (2 ca mua trứng/gà, 8 ca quầy và luồng cũ), 1 WPE WebKit 375 px (Linux, giả lập). Kiểm tra giao dịch thật trên trình duyệt cục bộ, không kiểm thử thiết bị vật lý.

- Hàng chơi được trong bản thử: chuối, cà chua, gạo, tỏi, trứng và khay thịt gà; G09 mua nước vẫn dùng luồng cửa hàng riêng.
- v1, v2 và v3 vẫn đọc theo phiên bản gốc. Luồng v4 không thay giá cũ, Travel hoặc hồ sơ học. Không đổi cấu hình bật bản thử.
- [Biên nhận desktop](fresh-receipt-desktop.webp) · [Biên nhận 375 px](fresh-receipt-mobile.webp).
- Nghiệm thu chỉ áp dụng cho bản thử kỹ thuật; chưa phát hành production hoặc kiểm tra điện thoại vật lý. Trượt học liệu P2 đã biết (504 so với 500) không được sửa trong batch này.
