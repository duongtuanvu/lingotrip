# Kiểm thử RPG03-B01

Unit và kiểm tra kiểu: subscriber typed, map/language/session isolation, hủy listener, history bounded và dedupe, thứ tự tick/sequence, không nhận payload lạ hoặc text người học, chống event storm và chịu lỗi listener. PRNG được đối chiếu replay theo cùng seed, seed khác, tiếp tục từ snapshot và dữ liệu không hợp lệ. Chưa có E2E publisher vì B01 không nối gameplay.

Local: lint, format, validate, typecheck/build và 84 unit tests PASS (5 bài mới).

## B02

Unit/integration: world transitions, cập nhật tọa độ không phát per-frame, session lifecycle, scope locale, giao dịch kho thật phát đúng một lần và restore không replay, đánh giá unknown không biến thành sai. Playwright pilot desktop/375 px kiểm tra số thứ tự bus tăng khi nhặt/trả, trạng thái giữ qua reload. Chưa dùng kết quả giả lập làm kiểm thử thiết bị thật.

CI B01: [Actions](https://github.com/duongtuanvu/lingotrip/actions/runs/48084642377), lần đầu 45/46 do cảnh sân bay khởi động sau ngưỡng test, local lặp ca đó 8/8 PASS; lần chạy lại nguyên commit và nguyên test PASS, sau đó mới merge.
