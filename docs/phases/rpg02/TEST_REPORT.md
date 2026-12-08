# Kiểm thử RPG02-B01

Unit: migrate dữ liệu cũ và scope locale, giữ quyền sở hữu qua nhặt/thả/giao/nhận, mua/bán/dùng, lỗi giá/số lượng/số dư, chống lặp, chống snapshot hỏng và bảo toàn số lượng với 24 seed. Chưa có kiểm thử trình duyệt cho thao tác kho đồ vì B01 chưa nối UI. Kiểm thử hồi quy trình duyệt vẫn chạy trong GitHub Actions.

Local: lint, format, validate, typecheck/build và 76 unit tests PASS (6 ca mới).

## B02

Unit kiểm tra ghi cùng bước pilot và trạng thái kho, khôi phục và không nhận/trả hai lần, giữ save cũ và số dư, scope London, không ghi đè save hỏng hoặc đã quan sát từ tab khác. Playwright chạm canvas ở cảnh chợ, xem vật phẩm trong hành lý, tải lại, trả cho NPC và kiểm tra đồ đã ra khỏi hành lý, cả desktop lẫn giả lập 375 px; thiết bị thật chưa được kiểm tra.
