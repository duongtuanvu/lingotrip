# H04 · Tiền công logistics tại chợ Bắc Kinh

- Trong **Đi thử Life** ở chợ Bắc Kinh, Tôn Mỹ báo mức công mô phỏng **6 CNY** trước khi người chơi nhận đơn. Chọn nhãn hoặc cân đúng chưa tạo thu nhập. Chỉ ca mới nhận từ H04 và bàn giao hợp lệ mới tạo một khoản công chờ nhận.
- Người chơi trở lại gặp Tôn Mỹ để nhận khoản công còn lại, kể cả ngoài giờ làm hoặc sau khi sang ngày mới. Ví Life chưa mở sẽ được khởi tạo với 0 CNY khi bấm nhận. Khoản công đi vào sổ ví có sẵn, không tạo số dư thứ hai.
- Bản lưu logistics v2 ghi nhận bàn giao và ngày công trong một lần ghi; giữ v1 riêng để tab cũ không thể ghi đè khoản công. Ca thực hành v1, kể cả chưa bàn giao, không trở thành ca có lương. Khoản công v2 không bị xóa nếu ví không ghi được. Mã `life-wage-logistics-day-N` chống trả trùng cả khi đã cộng tiền nhưng chưa dọn bản ghi được.
- Ca dùng khóa đồng hồ → logistics. Nhận công giữ khóa logistics trước khi ghi ví. Danh sách chờ có giới hạn 180 khoản; khi đầy, báo người chơi nhận một khoản trước khi bàn giao, không âm thầm bỏ khoản nào.
- Chỉ mô phỏng ở Life Trung Quốc, không đổi Travel/London, Worker hoặc D1. Không phát hành production.
- Giới hạn ví giữ nguyên: 4.096 mục đã áp dụng. Nếu ví chạm giới hạn hoặc không lưu được, ứng dụng báo chưa nhận được tiền; chứng từ còn chờ trong bản lưu ca, không tự xóa hay cấp tiền mới. Nếu danh sách chờ cũng đã đầy, cần khôi phục khả năng ghi ví trước khi bàn giao thêm các ca có lương.

## Kiểm thử ứng viên

- PASS: build (typecheck và kiểm nội dung), ESLint đúng phạm vi, 17 Node. Có tình huống lỗi ghi bản lưu khi bàn giao, lỗi ghi ví, hai lần nhận đồng thời, lỗi dọn chứng từ sau khi ví đã ghi, đổi ngày, tab cũ ghi lại v1 và dữ liệu không hợp lệ.
- PASS: Chromium desktop và viewport 375 px, 8 kịch bản đã chạy qua trên cùng bản build. Lần chạy đầu 7/8 vì ca đường trắng desktop hết thời gian chờ lúc canvas khởi động; chạy lại đúng ca desktop một worker, không đổi code/test: 1/1 PASS.
- PASS: WebKit Linux viewport 375 px, 1 kịch bản đi gặp Tôn Mỹ → dán nhãn → bàn giao → tải lại → nhận đúng 6 CNY vào ví chưa mở.
- Không phải iPhone/Safari thật. Không chạy production. Không ghi GitHub Actions PASS.
