# Chợ Bắc Kinh: một đơn táo từ chọn đến nhận hàng

- Base: `41f1e8ab42e88dde95a60fac13293cd466f8cbd6` (PR #266).
- Branch: `feature/e3-market-apple-order`.
- Phạm vi: `?visual-style=cartoon&map-actions=preview`, chỉ ở chợ Bắc Kinh. Không đổi mặc định, không đổi Worker/D1/PWA và không phát hành thủ công.

## Cách thử

1. Tới quầy trái cây của Tôn Mỹ và chọn từ một đến năm quả táo.
2. Đi tới cân ở quầy tính tiền. Số quả xuất hiện trên cân trong bản đồ; chọn số gam đúng với số hiển thị.
3. Đi tới bàn đóng gói. Khi đóng gói, túi giấy xuất hiện trên bàn.
4. Quay lại Tôn Mỹ, thanh toán và nhận táo. Túi trên bàn biến mất. Kiểm tra tiền trong ví, số táo trong túi và lượng bán còn lại tại quầy.
5. Có thể hủy đơn trước khi trả tiền hoặc tải lại để tiếp tục bước đang làm.

Mỗi quả có khối lượng mẫu 210 g riêng cho tình huống này. Giá 2 CNY/quả là tiền trong trò chơi. Cân sai, hủy, đóng gói và mở lại phiếu đã trả tiền không tự trừ tiền. Ví, hàng của quầy, hàng trong túi và phiếu thanh toán được lưu cùng một bản ghi. Nếu lưu thất bại hoặc phát hiện bản ghi đã đổi ở tab khác, thao tác thanh toán bị từ chối và không làm đổi dữ liệu trong phiên hiện tại.

Bản thường giữ nút mua ngay. Các bài cân lại 500 g và đơn đóng gói theo nhãn vẫn là bài riêng. Không có di chuyển hoặc giao túi bằng animation riêng; túi đã đóng là vật thể trực quan trên bàn.

## Kiểm tra

- Build, TypeScript, ESLint và Prettier trong phạm vi thay đổi.
- 18 ca Node gồm đơn táo, cảnh chợ và hồi quy ví nhà hàng. Kiểm tra thứ tự, số cân sai, hủy, reload, bản lưu lỗi, tab đọc cũ và lỗi ghi.
- Chromium desktop và mobile giả lập 375 px: di chuyển trong lối chợ bằng chuột/chạm, cân, đóng gói, thanh toán một lần, mở lại phiếu và hủy. Kịch bản mua ngay cũ được kiểm tra riêng.
- Trong ca mua hai quả: cân 420 g; ví 300 → 296 CNY, tồn quầy 8 → 6 quả, hành lý nhận 2 quả. Một bút toán -4 CNY.
- Worker không chạy trong lượt này; phần hội thoại dùng nội dung đóng gói sẵn. Chưa thử WebKit hay điện thoại thật. Không kết luận CI hoặc nghiệm thu phát hành từ các lượt kiểm tra local.

## Hồi quy bổ sung trên cùng bản build

Bốn ca bổ sung đạt: mua trực tiếp trên Cartoon khi tắt cờ thao tác và khôi phục đơn qua Service Worker trong chế độ ngoại tuyến, mỗi kịch bản trên Chromium desktop và 375 px. Đơn ngoại tuyến hoàn tất cân, đóng gói và trả tiền; sau lần tải lại ngoại tuyến thứ hai, còn đúng một khoản ghi nợ và một phiếu. Lần desktop hoàn tất sau khi chuyển Chromium sang bộ nhớ chia sẻ; các lượt desktop trước đó có tiến trình trình duyệt bị lỗi hoặc canvas bị mất. Đây là kiểm thử môi trường giả lập, không phải Safari hoặc PWA trên điện thoại thật.
