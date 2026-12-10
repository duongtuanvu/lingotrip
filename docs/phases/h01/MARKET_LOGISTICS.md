# H01 · Ca thực hành logistics ở chợ Bắc Kinh

Nhân vật logistics trong Life có thể nhận yêu cầu của Tôn Mỹ trong ca 08:00–12:00 từ thứ Hai đến thứ Sáu theo **đồng hồ trong game**. Đi đến Bàn đóng gói, chọn nhãn cho một túi muối, rồi đi trở lại bàn giao trực tiếp cho Tôn Mỹ. Hai vị trí tách biệt. Chọn nhầm 白糖 (đường trắng) sẽ nhận giải thích và được thử lại; 盐 (muối) mới chuyển sang bước bàn giao. Từ vựng dùng học liệu đã phát hành. Ngoài ca không nhận việc mới.

Trạng thái được lưu ngay ở từng bước, có thể tải lại giữa chừng và không bàn giao hai lần trong cùng ca. Bản lưu logistics tách theo Life Bắc Kinh; khóa đồng hồ rồi khóa tiến độ để từ chối hành động cũ sau khi đổi ngày, giữ nguyên dữ liệu lỗi. Bản thử không phát tiền công, không thêm vật phẩm vào túi và không đổi nội dung Travel hay ca khách sạn.

H01 là bài thực hành đóng gói có đường đi và NPC thật. Chưa có mô hình túi mang theo, công việc dài hạn hay tiến trình nghề.

Build, TypeScript, manifest, ESLint phạm vi và 17 Node đạt. 4 Chromium desktop/375 px và 2 WebKit Linux 375 px đạt: đi từ Tôn Mỹ đến bàn, chọn sai rồi đúng, tải lại, quay về và bàn giao, không bàn giao lặp, hết ca không nhận mới. Không kiểm thiết bị thật hoặc production.
