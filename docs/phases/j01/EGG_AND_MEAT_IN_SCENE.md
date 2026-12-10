# J01-B03D · Khay trứng và tủ thịt trong cảnh chợ

Chỉ xuất hiện ở Life Bắc Kinh với `life-market-food=mixed-preview`. Khay thật có sáu quả trứng nằm trong các ô và tủ mát nắp kính có hai khay thịt đóng kín. Hình vẽ dùng texture render tại chỗ, có chân, bóng tiếp xúc, chiều sâu và vùng chạm theo vật thể khi camera thay đổi, không thay bằng bảng ghi tên.

Đặt hai vật thể ở mép bắc cạnh các sạp hiện có; đường đi cũ từ sạp trái cây/rau củ, gạo, rổ tỏi tới cân, bàn đóng gói, Tôn Mỹ và lối ra đều còn. Khi tiếp cận vật thể, game hiện đúng tên “Khay trứng” hoặc “Tủ thịt tươi”. Không mở giỏ hoặc mua khi chạm hai vật thể này: giá, tồn và từ vựng chi tiết sẽ là bước riêng sau khi hình và tương tác được xác minh.

Không ghi ví hay đổi Travel, G09 hoặc mặc định của bản thử chuối. Không triển khai production.

## Kiểm thử

- Build, typecheck, ESLint và Prettier theo phạm vi; 8 Node gồm đường đi, vị trí vật thể và giỏ hỗn hợp.
- Chromium desktop và touch 375 px giả lập: 4 ca tương tác/vắng mặt ở bản mặc định và 2 ca mua tỏi/gạo sau khi thay cảnh.
- [Khay trứng desktop](fresh-egg-desktop.webp) · [Khay trứng 375 px](fresh-egg-mobile.webp) · [Tủ thịt desktop](fresh-meat-desktop.webp) · [Tủ thịt 375 px](fresh-meat-mobile.webp).
- Chưa xác minh trên điện thoại thật; không chạy lại toàn bộ regression.
