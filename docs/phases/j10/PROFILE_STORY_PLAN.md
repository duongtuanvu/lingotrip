# J10-B01 · Kế hoạch cuộc sống theo hồ sơ

Bản thử Life Bắc Kinh có **Kế hoạch cuộc sống** cho nhân viên logistics và nhân viên văn phòng. Hoàn cảnh xuất phát định hướng phần mở đầu; mục tiêu đã lưu thay đổi thứ tự các lựa chọn. Gợi ý không bắt buộc, không tự nhận việc, không chuyển cảnh và không thu/phát tiền. Không tạo bản lưu nhiệm vụ thứ hai: khi mở, bảng đọc trực tiếp tiến độ hiện có.

- **Logistics:** bàn giao và nhận đúng tiền công có biên lai; cuộc hẹn chỉ hoàn thành khi đã gặp Tôn Mỹ, không tính lúc nhận lời. Có thể dùng tiền công tự chọn thuê căn hộ, mua nguyên liệu và nấu một bữa thật.
- **Văn phòng:** chỉ tính lần báo lại lịch họp cho Lý Mai sau khi đã xem và đặt phòng. Các lựa chọn xử lý trùng lịch hoặc tìm biên bản chỉ hiện hoàn thành khi có kết quả tương ứng từ trò chơi. Chưa có tuyến lương văn phòng dùng để tự chi trả sinh hoạt, nên không yêu cầu thuê căn hộ/nấu ăn cho tuyến này.
- **Giữ nguyên tiến độ:** không đổi nhân vật, đồng hồ, ví, dữ liệu Travel/London hoặc hành vi khi chưa bật bản thử. Mốc bữa ăn còn được công nhận nếu bắt đầu chuẩn bị bữa sau. Đổi mục tiêu ngay trong kế hoạch là J10-B02, chưa thuộc batch này.

Mở `/?life=walk&destination=china&life-clock=preview&life-story=preview` sau khi tạo nhân vật hợp lệ. Khi chưa chỉ định cờ riêng, bản thử logistics mở thêm các tương tác mua nguyên liệu, nấu ăn và hẹn Tôn Mỹ; bản thử văn phòng mở tương tác giúp tìm biên bản. Không thay đổi chế độ mặc định hoặc deploy.

## Kiểm thử

- Build (TypeScript, kiểm tra phát hành ngôn ngữ và gói offline), ESLint, Prettier; **52/52 Node** theo phạm vi.
- **6/6 Chromium** desktop/375 px và **3/3 WPE WebKit Linux** ở 375 px. Office tạo hồ sơ từ Studio, đặt phòng chưa tính hoàn tất, chỉ tính sau khi báo đúng cho Lý Mai. Logistics tạo và thực sự bắt đầu ở sân bay; ca kiểm thử đặt lại vị trí đến chợ để tập trung vào H04, không dựng kết quả, giờ, quan hệ hay ví. Đi bộ, đóng gói, bàn giao và nhận 6 CNY đều thao tác thật; bàn giao không tự tính đã nhận công. Tải lại giữ đúng kết quả; Travel/London không đổi.
- [Văn phòng trên 375 px](office-story-mobile.webp) · [Logistics trên desktop](logistics-story-desktop.webp). Chưa kiểm thử điện thoại thật, chưa phát hành và không ghi CI PASS.
