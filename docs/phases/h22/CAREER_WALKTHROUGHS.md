# H22 · Kiểm thử nối tiếp các tuyến Life

Các ca tích hợp không nạp sẵn kết quả nghề. Cả desktop và mobile 375 px giả lập đều thao tác thật với NPC, vật thể và lối đi. Báo cáo này không biến kết quả của từng tuyến thành nghiệm thu toàn bộ Phase H hoặc production.

| Tuyến     | Điểm bắt đầu                                                                       | Trình tự được kiểm tra                                                                                                                                                            |
| --------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Văn phòng | Tạo nhân vật trong Studio, chỉ đặt dấu kiểm để phát hiện ghi đè Travel             | H14: chọn phòng họp và báo Lý Mai. H20: phòng bận, đổi phòng, báo lại đúng, thử câu sai, khôi phục sau tải lại.                                                                   |
| Sinh viên | Hồ sơ sinh viên, đồng hồ 09:00 và vị trí khách sạn dựng. H13/H18 đều chưa bắt đầu. | H13: đi sân ga, đọc biển, nhận tài liệu, thử sai giờ và điểm danh đúng. H18: đọc thông báo, đổi phòng đúng cho nhóm 2 và báo lại chị Lan. Nhớ tiến độ và giữ vị trí Life ban đầu. |
| Nhà máy   | Tạo nhân vật nhà máy trong Studio, không dựng kết quả H15 hoặc H19                 | H15: đọc đủ bốn thùng, thử sai số lượng và báo đúng. H19: chọn đúng thùng, mang vào khu tạm giữ, thử sai rồi báo quản ca; tải lại giữa lúc mang.                                  |

Phần còn lại của Phase H: [đối chiếu các tuyến](../h/CAREER_COVERAGE.md). I01 chỉ mở sau khi đủ bằng chứng theo [tiêu chí nghiệm thu](../h/CAREER_ACCEPTANCE.md). Thiết bị thật và production có cổng riêng.

Bản `01f566b`: build/type/nội dung/PWA, ESLint/Prettier phạm vi, 6 ca Chromium qua cả desktop và mobile 375 px giả lập. Batch chỉ thêm bài test và tài liệu, không đổi gameplay hoặc chạy lại toàn bộ hồi quy main.

## H22-B02 · Khách sạn

Hồ sơ nhân viên, vị trí sảnh và đồng hồ thứ Tư 14:00 được dựng; không dựng tiền công, đơn phòng hoặc kết quả G08/H06/H12. Người chơi tự nhận 8,00 CNY sau bài thực hành, làm thủ tục trả phòng, đọc bảng giờ và xử lý yêu cầu trả phòng muộn. Ca thử sai rồi sửa, tải lại giữa bước và kiểm tra ví, đồng hồ, dữ liệu H06 và Travel giữ nguyên sau khi đã nhận tiền công. Hai ca Chromium desktop và mobile 375 px giả lập đạt; không đổi runtime.
