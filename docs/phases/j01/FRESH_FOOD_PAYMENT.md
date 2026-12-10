# J01-B03F · Tồn kho, ví và biên nhận v4

Trứng và khay thịt gà là hai loại hàng lưu theo đơn vị đếm, không phải theo gram. Lần mua đầu cấp tồn mô phỏng ở Tôn Mỹ (12 quả, 6 khay). Mỗi món ghi một lần chuyển và cả giỏ chỉ trừ tiền một lần. Bản nháp tồn và chuyển hàng không được lưu nếu thiếu tiền, thiếu hàng hoặc giao dịch không hợp lệ. Báo giá cũ hết hiệu lực nếu ví đổi khi chờ khóa. Yêu cầu cùng khóa Web Locks của ví Life, đồng thời kiểm tra người chơi còn ở cạnh Tôn Mỹ trong đúng phiên cảnh.

Biên nhận tái dựng từ mã giỏ và kiểm tra chuỗi giao dịch đúng thứ tự, đúng số tiền. Không dùng số dư hiện tại thay số dư trên biên nhận. Đọc lại biên nhận không ghi dữ liệu; biên nhận v1–v3 và G09 không đổi.

## Kiểm thử

- Build, typecheck và lint/format theo phạm vi. 49 Node theo phạm vi gồm báo giá, biên nhận, thanh toán và kiểm thử tầng ghi.
- 4 ca Chromium desktop và 375 px giả lập với hai tab cùng website, Web Locks và LocalStorage thật. G09 đi trước làm báo giá cũ mất hiệu lực; sau khi xác nhận lại, ví trừ 1.400 fen đúng một lần cho 2 quả trứng và 1 khay gà, kể cả khi tải lại và thử lại. Đổi cảnh khi chờ khóa không ghi ví. Ca này dùng fixture vị trí, chưa phải luồng tại quầy.
- Kiểm tra chéo có hai assertion không đạt do cùng sai lệch đã được được ghi nhận ở J01-B01A: `learning-inventory.test.ts` mong đợi 500 từ trong khi kho có 504. Batch không đổi kho từ hoặc nới assertion.

Chưa có nút mua trứng/thịt trong gameplay. Không deploy production.
