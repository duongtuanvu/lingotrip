# J09-B04 · Nhận tiền công logistics theo tuần

Trong bản thử Bắc Kinh (`life-weekly-pay=preview` cùng đồng hồ Life), người chơi có thể gặp Tôn Mỹ tại chợ và xem các ca logistics đã hoàn thành nhưng chưa lĩnh trong **tuần đã kết thúc sớm nhất**. Bảng ghi từng ngày, 6 CNY mô phỏng mỗi ca và tổng cộng trước khi người chơi xác nhận. Không có nhận tự động; có thể hủy hoặc tiếp tục lĩnh từng ca bằng cách cũ.

Chỉ dùng bằng chứng H04 có từ save phiên bản 2. Không suy ra công từ bài luyện không có ngày, không tính lại ca đã nhận và không đụng đến tuần đang mở. Lệnh ghi lại dùng mã giao dịch H04 của từng ngày và lưu Ví Life một lần; tab thứ hai không thể nhận lại. Số dư và chỗ ghi phải đủ cho toàn bộ lượt cùng các khoản dự phòng bữa ăn/hoàn tiết kiệm. Báo giá không còn khớp, người chơi rời quầy hoặc không đủ chỗ ghi thì không trả một phần. Không đổi tiền huấn luyện khách sạn, hợp đồng thuê cũ hoặc dữ liệu Travel/London. Không có giao dịch tiền thật.

## Phạm vi nghiệm thu

J09 gồm lĩnh công theo kỳ ở tuyến logistics, chi phí thuê định kỳ có xác nhận, chọn tiết kiệm và hoàn tiền trong game. Phạm vi chấp nhận là lát cắt Bắc Kinh; không tính lương tuần cho nghề khác nếu chưa có bằng chứng ca hợp lệ. Vé, chi phí ăn uống và các giao dịch cũ vẫn dùng quy tắc riêng. Đường chơi xuyên nhiều ngày và nhiều nghề thuộc J11.

## Kiểm thử

Build có kiểm tra manifest ngôn ngữ và đóng gói offline. 50 ca Node theo phạm vi logistics, tiết kiệm và thuê nhà, gồm ghi ví nguyên tử, tranh chấp nhận công giữa hai tab, sổ gần đầy và rời quầy khi đang xác nhận. Các ca trình duyệt dùng trạng thái ca đã hoàn tất được tạo qua bộ chuyển trạng thái H04; thao tác tiếp cận Tôn Mỹ, hủy và xác nhận thực hiện trong gameplay. Điện thoại 375 px là giả lập; chưa xác minh thiết bị thật, không deploy và không ghi nhận CI PASS.

Chromium **8/8** desktop và 375 px gồm 6 ca trả công tuần và 2 lượt H22 chơi từ ca thật chưa có tiến độ; WPE WebKit Linux **3/3** ở 375 px. TypeScript, ESLint, Prettier đều đạt. [Ảnh xác nhận thật trong Chromium 375 px](weekly-logistics-pay-mobile.webp).
