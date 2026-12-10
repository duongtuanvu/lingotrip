# J04-B02 · Lau mặt bàn trong căn hộ

Bản thử Life Bắc Kinh: thêm `life-home-cleaning=preview` rồi chạm hoặc bấm vào **bàn trong phòng khách**. Nhân vật đi đến cạnh bàn. Cùng lúc bật `life-home-meal=preview` thì việc lau bàn xuất hiện ngay trong bảng thao tác bữa ăn, không mở thêm hộp thoại.

- Lau bàn là lựa chọn tùy ý, mất 5 phút mô phỏng và không tốn tiền.
- Khi bàn còn món ăn hoặc đĩa trống, lau bàn bị chặn. Người chơi vẫn dùng bữa và đem đĩa đến bồn rửa theo quy trình J02.
- Chỉ thao tác khi đang đứng gần bàn trong căn hộ, còn lượt thuê đủ thời gian và dữ liệu bữa ăn hợp lệ. Hai lần bấm vào cùng lượt xác nhận không được cộng giờ hai lần.
- Chỉ đồng hồ Life được ghi. Ví, món ăn, nguyên liệu, chậu cây và tiến độ học giữ nguyên. Không đổi mặc định, không triển khai production.

## Kiểm thử

- Node: xác nhận giới hạn lượt thuê, vị trí, trạng thái đĩa, ghi đồng hồ và giao dịch hai tab; hồi quy bữa ăn, cây và khu vệ sinh.
- Trình duyệt: dùng chuột/chạm trực tiếp vào bàn và bếp, kiểm tra tải lại, trạng thái bữa ăn và ví được lưu.

Kết quả local: build/TypeScript và kiểm tra nội dung đạt; 24 Node, 10 Playwright Chromium (desktop và mobile mô phỏng 375 px), 2 Playwright WPE WebKit Linux (375 px) đạt. Không thay cho kiểm thử trên iPhone thật.
