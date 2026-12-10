# J06-B01 · Cầu lông tại công viên Bắc Hải

Bản thử Bắc Kinh: mở Life với `life-clock=preview&life-badminton=preview` rồi tới Bắc Hải. Người chơi có thể đi tới Lâm Ninh để nhận lời mời hoặc bỏ qua và tiếp tục dạo công viên. Sân tập miễn phí từ 08:00 đến trước 19:00 theo đồng hồ Life, không dùng thời gian thực. Trận đã bắt đầu không bị cắt khi qua giờ đóng.

- Sân có mặt sân, vạch, lưới và hai điểm đón cầu. Lưới có va chạm và hai cửa cũ tiếp tục dẫn tới mọi điểm trước đây. Cảnh có vợt và đường cầu qua lưới; giảm chuyển động hiển thị điểm đến của cầu mà không bắt buộc xem đường cầu bay.
- Lâm Ninh giao ba lượt có hướng dẫn tiếng Trung giản thể, pinyin và tiếng Việt. Tiến đến vùng được chỉ trên sân bằng click/chạm hoặc bàn phím, đợi cầu tới rồi bấm **Trả cầu**. Tập có hướng dẫn, không giới hạn thời gian phản xạ. Có thể nghỉ bất cứ lúc nào và xem kết quả của buổi tập.
- Kết quả không cấp tiền, điểm nghề hay thành tích. Không ghi ví, đồng hồ, hồ sơ hoặc dữ liệu Travel/London. Lưu vị trí di chuyển vẫn dùng cơ chế cũ; tải lại hoặc rời bản đồ kết thúc phiên tập tạm. Chuyến đi dạo với Marta, hai lối ra và điểm học vẫn thuộc luồng cũ. Không thêm gym, giải đấu hoặc phát hành production trong batch này.

## Kiểm thử

- Build, TypeScript, ESLint, Prettier; 18 Node theo phạm vi Bắc Hải.
- Bản cuối: 10 Chromium desktop/375 px DPR 3 và 5 WPE WebKit Linux 375 px. Đã chơi đủ ba lượt tại hai vạch với chuyển động thường và giảm chuyển động, nghỉ giữa buổi, giờ 07:59 và 19:00, kiểm tra hồ sơ/ví/đồng hồ không đổi. 6 hồi quy trình duyệt riêng cho chuyến Marta đã đạt trên bản tích hợp trước khi bổ sung kiểm tra cầu đến và ẩn nhãn khi đang tập.
- Lần đầu WPE không chụp được canvas bằng locator dù đã tới vạch. Bản cuối giữ tất cả bước gameplay trên WPE và chỉ thu ảnh bằng Chromium. Kiểm thử mobile là giả lập; chưa có máy thật hoặc lượt tự động riêng dùng bàn phím.

[Ảnh sân và điểm đón trên mobile](beihai-badminton-ready-mobile.webp) · [Kết quả sau ba lượt](beihai-badminton-result-mobile.webp).
