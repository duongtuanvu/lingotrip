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

## H22-B03 · Logistics, bán lẻ và nhà hàng

| Tuyến     | Dữ liệu khởi đầu                                                                                                   | Luồng đi thật                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Logistics | Hồ sơ, vị trí ban đầu ở chợ, ngày 1 mặc định; không dựng lương, quyền xử lý hay kết quả phiếu.                     | Nhận ca, cân và bàn giao, nhận đúng tiền công, được giao trách nhiệm kiểm phiếu. Giữ hàng lệch, kiểm lại, xin duyệt; xác nhận địa chỉ và đặt gói lên xe chờ đúng vị trí. |
| Bán lẻ    | Hồ sơ, vị trí và đồng hồ mở ca; cả ba bản ghi công việc chưa tồn tại.                                              | Hoàn thành đơn thường, giao nước sau khi khách thứ nhất đồng ý, sau đó tôn trọng quyết định khách thứ hai không đổi hàng, không thu tiền.                                |
| Nhà hàng  | Tạo nhân vật tại Studio, chuẩn bị đồng hồ 11:45 và dấu kiểm dữ liệu Travel; không dựng phiếu thường hay phiếu đổi. | Nhận, đọc và giao phiếu thường, xác nhận chưa mở phiếu đổi trong cùng ca; sử dụng nút chờ trong game sang ngày 2, mở phiếu đổi và giao đúng cho bếp.                     |

## Kết luận phạm vi Phase H

Bảy tuyến Bắc Kinh đã có kiểm thử liền mạch bằng thao tác thực, mỗi tuyến trên Chromium desktop và mobile 375 px giả lập. Tiến triển nghề có bằng chứng: Tôn Mỹ giao quyền kiểm phiếu sau công việc đã trả công; lễ tân nhận thêm trách nhiệm sau thực hành; văn phòng lưu hai kết quả lịch họp riêng; bán lẻ phân biệt đồng ý với từ chối. Không có bằng chứng cho hệ thống chức danh hoặc lương đầy đủ ở mọi nghề, cũng không mở rộng kết luận sang London.

Kết quả này đủ mở I01 trong phạm vi kỹ thuật đã định, không coi đó là nghiệm thu production. WebKit Linux chưa chạy lại được ở checkpoint này do môi trường thiếu các thư viện GTK 4, Graphene và WOFF2; chưa thử thiết bị vật lý. Giữ quyết định phát hành riêng.

Phạm vi ứng viên cuối trên `32c89eb`: 6 ca Chromium H22-B03 và 8 ca H22-B01/B02 trước đó trên cùng runtime; 82 test Node hồi quy nghề, đồng hồ được xác minh qua luồng chờ trong game, cùng lint/format/type phạm vi. Không chạy lại toàn bộ main hay ghi CI PASS.
