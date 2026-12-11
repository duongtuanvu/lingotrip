# Chợ Bắc Kinh · Hai dãy quầy có người bán

## Phạm vi

- Bản xem trước ban đầu dùng ba quầy để thống nhất bố trí. Bản tích hợp mở rộng thành sáu quầy chia hai dãy: trái cây, rau củ, hàng khô, trái cây theo mùa, rau lá và gia vị.
- Mỗi quầy có người đứng phía sau; giữa hai dãy chừa lối đi. Bàn nếm và kho hàng cạnh dãy; cân và bàn đóng gói là cụm dịch vụ riêng. Cửa và các ID hàng, NPC Tôn Mỹ, trạm cân, bàn đóng gói giữ nguyên.
- Dùng bố trí này mặc định trên chợ Cartoon; Classic và bộ kết xuất legacy giữ bố trí riêng. Không cần cờ URL bản xem thử. Không đổi HUD, điều kiện mở các chức năng thử nghiệm, giá, dữ liệu lưu hay hạ tầng.
- Hai dãy được tính trong tọa độ bản đồ và vật cản thật. Tôn Mỹ có điểm phục vụ phía trước quầy và đường vòng phía tây khi đi hẹn. Nếu một save cũ rơi trong quầy, bộ phục hồi đặt nhân vật ở ô đi được gần nhất và vẫn kết nối với lối vào. Các người bán nền chưa có nhiệm vụ/hội thoại mới.
- Sáu ảnh WebP render bằng Blender riêng cho mặt hàng. Nhân vật dùng tài nguyên đã có của dự án, trong đó hai dáng tĩnh được cắt từ bộ sprite đô thị để không giống avatar mặc định. Không có dịch vụ tạo hình lúc chơi.
- Bản review ảnh không thay cho kiểm thử chơi thật và không phải quyền deploy production.

## Kiểm chứng

- Kiểm thử hình học và tương tác: thứ tự sáu quầy, chân NPC phía sau, lối đi, điểm tương tác chợ, đường hẹn của Tôn Mỹ, và phục hồi vị trí cũ. Classic vẫn chạy bố trí cũ.
- Build local gồm typecheck, kiểm tra ngôn ngữ và tạo cache PWA. Trên Chromium desktop và 375 px giả lập, đã xác minh di chuyển trực tiếp, cả sáu sprite quầy được nạp và scene vẫn nạp đủ khi mở lại từ Service Worker không có mạng.
- Ảnh desktop và 375 px được chụp từ canvas Phaser của bản build này. Chưa kiểm thử trên điện thoại thật; không tuyên bố đã phát hành.
- Local ở bản build `index-BD8HM0UN.js`: 30/30 kiểm thử Node, lint có phạm vi và 20 ca Chromium desktop/375 px đã đạt sau các lượt xác minh lại đường đi. Có mua và hủy giỏ, đúng biên nhận sau tải lại, kiểm tra đồ tươi và gia vị, cuộc hẹn Tôn Mỹ, làm thiệp và chuỗi nếm trái cây. Các lượt đầu phát hiện và sửa điểm nhấp cũ rơi vào mặt biển hoặc vật cản; không bỏ các kiểm tra tiền và tiến độ.
