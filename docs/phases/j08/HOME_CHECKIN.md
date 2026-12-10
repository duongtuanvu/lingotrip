# J08-B02 · Hỏi thăm tại căn hộ

Trong Life Bắc Kinh, bật `life-clock=preview&life-phone=preview&life-home-checkin=preview`. Khi nhân vật có hợp đồng thuê G16 còn hiệu lực và đang ở trong căn hộ, có thể mở **Điện thoại → Hỏi thăm**. Không gắn sẵn vai trò gia đình cho nhân vật và không lấy dữ liệu liên lạc thật.

- **Người thân:** một lời hỏi thăm khi chuyển tới chỗ ở mới, với hai cách trả lời phù hợp hoàn cảnh.
- **Bạn bè:** một lời rủ luyện câu giao tiếp đời thường, có thể luyện cách hỏi đường tới siêu thị hoặc đề nghị để hôm khác.
- **Để lúc khác:** không bị trừ tiền, điểm hay cơ hội. Có thể quay lại chọn sau khi muốn. Sau khi hoàn tất, mở lại được nội dung của lần hỏi thăm ngay trong game.

Các câu đều có chữ Hán giản thể, pinyin và tiếng Việt. Điều kiện thuê nhà và vị trí kiểm tra từ trạng thái gốc trong game; không có mạng, SMS, danh bạ hoặc thông báo ngoài game. Không ghi ví hay đồng hồ. Đây là lát cắt người thân và bạn bè, không giả định tình trạng hôn nhân hay tình cảm.

## Kiểm thử

19 Node theo phạm vi căn hộ/điện thoại, build/TypeScript, ESLint và Prettier. 10 Chromium desktop/375 px DPR 3 và 5 WPE WebKit Linux 375 px: vào cửa thật, hoàn thành cả hai loại hội thoại, mở lại sau tải lại, hoãn và chọn lại; ngoài nhà, không có hợp đồng, hợp đồng hết hạn hoặc tắt cờ đều không ghi trạng thái. Kiểm tra không có yêu cầu ghi HTTP từ lượt hỏi thăm. Không thử máy thật hay deploy.

[Ảnh xem lại cuộc hỏi thăm trên mobile](home-checkin-mobile.webp).
