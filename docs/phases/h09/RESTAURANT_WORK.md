# H09 · Ca làm tại nhà hàng Bắc Kinh

- Studio Bắc Kinh có nghề **Nhân viên nhà hàng**. Lựa chọn **Đang ổn định chỗ ở** cho hồ sơ mới bắt đầu trong nhà hàng; người có vị trí đã lưu vẫn tiếp tục ở vị trí ấy. London không có nghề này.
- Trong giờ ca 08:00–12:00, thứ Hai đến thứ Sáu tính theo đồng hồ trò chơi, hãy gặp **Cao Giai**, nhận phiếu, đến **Bàn giới thiệu món đạm** để đối chiếu tên món, số bát và ghi chú gia vị. Tới **Quầy nhận món** để bàn giao phiếu cho bếp. Có phản hồi riêng cho sai món, sai số bát và sai ghi chú.
- Hai phiếu luân phiên: **我要两碗西红柿鸡蛋面，不要放葱。** (Tôi muốn hai bát mì trứng cà chua, đừng cho hành lá) và **我要一碗牛肉面，少放辣椒。** (Tôi muốn một bát mì bò, cho ít ớt). Đây là sở thích gia vị trong trò chơi, không phải hướng dẫn xử lý dị ứng thực phẩm.
- Một phiếu mỗi ngày, giữ bước kiểm tra sau khi tải lại, không được bàn giao lặp. Không tạo món trong túi, thanh toán, tiền công hay đổi bản lưu Travel. Thực đơn/đặt món cho khách của Travel không đổi; các nghề Life khác không nhận nhiệm vụ này.
- Chỉ dùng bản lưu local, khóa đồng hồ rồi khóa ca nhà hàng để tránh ghi đè; không đổi Worker/D1 hay dùng AI, không deploy.

## Kiểm thử
- Build, TypeScript, schema ngôn ngữ, ESLint và Prettier theo phạm vi: đạt. 20 ca Node đạt, gồm ca nhà hàng mới và hồi quy nhóm hồ sơ, cửa hàng, lịch ca và điểm xuất phát.
- Studio Chromium desktop và 375 px chỉ cho chọn nghề ở Bắc Kinh. Kịch bản cuối đạt cả desktop và 375 px: người chơi vào nhà hàng từ hồ sơ mới, chạm Cao Giai, bàn món và quầy nhận món; chọn sai tên, số bát và gia vị trước khi sửa đúng, tải lại giữa chừng rồi giao phiếu. Ví Life và bản lưu Travel không đổi.
- Bản thử đầu phát hiện thẻ và bàn món trùng nhau về vùng chạm; bản cuối sử dụng bàn món có thể chạm trực tiếp, không đổi đồ họa hoặc chặn đường ra. Điểm di chuyển của kiểm thử nằm ngoài vùng chạm cửa ra. Chưa thử WebKit/điện thoại thật, chưa triển khai production.
