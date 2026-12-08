# Kiểm thử RPG03-B01

Unit và kiểm tra kiểu: subscriber typed, map/language/session isolation, hủy listener, history bounded và dedupe, thứ tự tick/sequence, không nhận payload lạ hoặc text người học, chống event storm và chịu lỗi listener. PRNG được đối chiếu replay theo cùng seed, seed khác, tiếp tục từ snapshot và dữ liệu không hợp lệ. Chưa có E2E publisher vì B01 không nối gameplay.

Local: lint, format, validate, typecheck/build và 84 unit tests PASS (5 bài mới).
