# H05 · Kiểm tra phiếu hàng ở chợ Bắc Kinh

- Sau khi ca logistics hợp lệ đã vào sổ ví Life, người chơi có thể nhận lời mời của Tôn Mỹ. Ca thực hành không lương, khoản công khách sạn hoặc ca có ngày ở tương lai không mở nhiệm vụ.
- Người chơi nhận nhiệm vụ tại Tôn Mỹ, tới cân trong chợ, đọc lời nhắn **请核对货物名称和重量。** và chọn yêu cầu đúng: đối chiếu tên hàng và khối lượng. Câu trả lời sai có giải thích; quay lại Tôn Mỹ sau khi sửa đúng mới được giao phụ trách bước kiểm tra. Người chơi có thể làm sau, không cản các ca bàn giao thông thường.
- Tiến độ ghi riêng theo hồ sơ Life Bắc Kinh. Bản ghi lưu cùng tham chiếu ca được trả công, kiểm lại mỗi khi đọc, ghi từng bước bằng Web Locks. Không mở vai trò, bản đồ hay cấp bậc khác; không thưởng tiền mới, không đổi Travel, tài nguyên, Worker, D1 hoặc lịch làm. Vai trò kiểm tra phiếu hàng tiếp tục được Tôn Mỹ nhắc lại khi gặp.

## Kiểm thử local
- Build, TypeScript và ESLint phạm vi thay đổi: PASS. 8 Node tests cho ca làm, ghi công và nhiệm vụ mới.
- 8 Chromium desktop/375 px: vòng nhận ca trả công → nhận nhiệm vụ mới → đi cân, chọn sai rồi đúng → tải lại → báo kết quả → tải lại, không đổi số dư; thêm ca đường trắng, rời ca lúc trưa và giữ gói hàng.
- 1 WebKit Linux 375 px: cùng vòng đầy đủ. Chưa thử điện thoại thật và chưa phát hành, không kết luận CI PASS.
