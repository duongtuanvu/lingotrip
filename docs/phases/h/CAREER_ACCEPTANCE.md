# Phase H · Nghiệm thu tuyến nghề Life

Phase H đặt việc học tiếng Trung vào công việc thực tế. Việc một nghề xuất hiện trong màn tạo nhân vật không có nghĩa là nghề đó có tuyến chơi hoàn chỉnh. Không dùng tiến độ đồ họa, số PR hoặc một lần build để đánh giá đã hoàn thành Phase H.

## Luồng nghiệm thu từng nghề

1. **Khám phá được:** Hồ sơ đúng nghề biết gặp ai hoặc tới đâu; có thể đi tới các điểm tương tác thực. Người chơi khác nghề vẫn dùng được vật thể và hội thoại gốc.
2. **Công việc có đầu và cuối:** Người chơi nhận yêu cầu, xác định ý nghĩa lời nói/phiếu, thực hiện đúng vai trò và thấy kết quả công việc. Không biến bấm xác nhận thành bằng chứng hiểu bài.
3. **Học từ tình huống:** Hiểu nhầm có phản hồi chỉ đúng khác biệt; thử lại hoặc hoãn được. Tên đồ vật và đơn vị không bị lược bỏ. Câu đối thoại tiếng Trung, pinyin và lời giải tiếng Việt khớp nghĩa trong tình huống.
4. **Lưu và tương thích:** Tải lại giữa bước và sau khi hoàn thành; bản ghi cũ/không đọc được, nghề khác, London và Travel không bị ghi đè. Đồng hồ, ví, gói hàng, chỗ ở và mua sắm cá nhân dùng đúng nguồn dữ liệu.
5. **Kết quả có ý nghĩa:** Có trạng thái hoàn thành hoặc bước tiến nghề được lưu và có thể xác minh lại. Nếu công việc không có tiền công thì không ghi ví; nếu có, dùng một mã phát sinh ổn định và kiểm tra không trả hai lần.
6. **Bằng chứng:** Chạy unit phạm vi và thao tác thật qua Playwright desktop + 375 px; thêm WebKit khi khả dụng. Ghi rõ điểm bắt đầu, phần dữ liệu dựng và phần thực sự chơi. Không coi viewport là kiểm thử trên máy thật.

## Phạm vi đang ưu tiên

| Tuyến | Công việc | Tình huống cần chứng minh |
| --- | --- | --- |
| Logistics tại chợ | Nhận đơn, đóng gói, cân, bàn giao; kiểm tra phiếu | Phân biệt nhãn và khối lượng; hàng lệch phiếu phải được giữ, xác minh lại và duyệt mới được gửi |
| Khách sạn | Làm thủ tục cho khách dưới vai trò lễ tân | Không nhầm khách ra ngoài với khách trả phòng; xác nhận và hướng dẫn trả thẻ, không làm thay đổi phòng người chơi |
| Bán lẻ | Chuẩn bị và giao hàng theo yêu cầu tại cửa hàng | Phân biệt mặt hàng và số lượng, kiểm tra ở quầy; việc của nhân viên không trừ tiền mua hàng của người chơi |

Tuyến nhà hàng có ca ghi món H09 và đổi món H10; chưa đại diện cho toàn bộ tiến triển nghề. Văn phòng, nhà máy và tuyến học tập vẫn là phạm vi phát triển, không được ghi hoàn tất vì các nghề trên đã hoạt động. Mở rộng ở nơi có bản đồ và vật thể phù hợp; không thêm lựa chọn nghề chỉ có tên rồi tính là tính năng.

## Quy tắc ghép batch

Các tuyến độc lập có thể code và kiểm thử song song. PR của từng batch chỉ mang file thuộc phạm vi, tạo nhánh từ `main` đã xác minh ngay lúc mở PR. Sau khi hợp nhất các tuyến, chạy một nhóm hồi quy chung cho bộ tạo nhân vật, vòng làm việc Life và hành vi cá nhân cũ; không lặp toàn bộ suite main cho từng sửa nhỏ. Kết quả local không thay thế duyệt production hoặc thiết bị thật.
