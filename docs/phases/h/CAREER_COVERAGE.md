# Phase H · Phạm vi nghề nghiệp đã kiểm chứng

Mốc kiểm kê ban đầu: `8a500ad` / PR #316. Trạng thái hiện tại: đạt phạm vi kỹ thuật Bắc Kinh theo [bằng chứng H22](../h22/CAREER_WALKTHROUGHS.md). Cả bảy vai trò Bắc Kinh đã có ít nhất một lượt chơi có đầu và cuối. Bằng chứng đến từ từng batch, không phải lượt nghiệm thu tích hợp. Desktop và 375 px trong các báo cáo là Chromium giả lập, không thay cho thiết bị thật.

| Vai trò   | Luồng đã có                                                                                                   | Còn thiếu                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logistics | [H16](../h16/DISPATCH_DESTINATION.md): kiểm địa chỉ và đưa gói ra xe; test dựng H08 đã xong.                  | [H17-B03](../h17/DISPATCH_JOURNAL.md) đã ghi đúng bước H16; [H22-B03](../h22/CAREER_WALKTHROUGHS.md) đã thử từ ca đầu đến xe chờ.                   |
| Khách sạn | [H12](../h12/HOTEL_LATE_CHECKOUT.md): tư vấn trả phòng muộn, không đổi phòng cá nhân; dựng điều kiện G08/H06. | [H22-B02](../h22/CAREER_WALKTHROUGHS.md#h22-b02--khách-sạn) đã thử chuỗi mở khóa, không dựng kết quả.                                               |
| Bán lẻ    | [H11](../h11/RETAIL_SUBSTITUTE.md): kiểm hết sữa, chỉ chuẩn bị nước khi khách đồng ý; dựng H07 đã xong.       | [H21](../h21/RETAIL_REFUSAL.md) xử lý khách từ chối, không bán và không thu tiền; [H22-B03](../h22/CAREER_WALKTHROUGHS.md) đã chạy từ ca đầu.       |
| Nhà hàng  | [H10](../h10/RESTAURANT_AMENDMENT.md): ghi, giao và đổi phiếu món, số bát và gia vị; dựng H09.                | [H22-B03](../h22/CAREER_WALKTHROUGHS.md) đã thử từ ca đầu sang ngày sau.                                                                            |
| Sinh viên | [H13](../h13/STUDENT_ORIENTATION.md): gặp chị Lan, đọc bảng, lấy tài liệu và điểm danh.                       | [H18](../h18/STUDENT_CLASSROOM.md) đã có: đổi phòng và báo lại. [H22-B01](../h22/CAREER_WALKTHROUGHS.md) đã thử hai ca, không dựng kết quả.         |
| Văn phòng | [H14-B02](../h14/OFFICE_SHIFT.md): nhận việc từ Lý Mai, đối chiếu giờ và phòng, báo kết quả.                  | [H20](../h20/OFFICE_CONFLICT.md) đã có hai phương án. [H22-B01](../h22/CAREER_WALKTHROUGHS.md) đã thử từ tạo hồ sơ.                                 |
| Nhà máy   | [H15](../h15/FACTORY_QUALITY.md): đọc bốn nhãn, phát hiện thùng sai và báo quản ca; có cửa hai chiều.         | [H19](../h19/FACTORY_QUARANTINE.md) đã có: mang đúng thùng đến pallet và báo quản ca. [H22-B01](../h22/CAREER_WALKTHROUGHS.md) đã thử từ tạo hồ sơ. |

London có lựa chọn hồ sơ riêng; không có bằng chứng tương đương bảy tuyến nghề Bắc Kinh.

## Trình tự đã thực hiện

1. H17-B02 và H17-B03 đã đọc các bước Office/Factory/H16 vào nhật ký. H21 đã có nhánh khách từ chối, không đổi cấu trúc bản lưu cũ.
2. Nghiệm thu tích hợp H18–H20 sau khi từng tuyến đã có đủ bằng chứng cục bộ. Mỗi nhiệm vụ mở từ kết quả trước đó, có vật thể hoặc người trong map, có phương án sửa khi hiểu sai và lưu được lựa chọn. Không tự phát tiền công.
3. Trước I01, kiểm thử tích hợp theo checklist: bắt đầu từ hồ sơ mới hoặc ghi rõ dữ liệu dựng, thử sai rồi sửa, lưu giữa và sau khi kết thúc, không lẫn vai trò, dữ liệu cá nhân, Travel hoặc London. Không lặp full suite trên main sau từng thay đổi nhỏ. Thiết bị thật và production giữ cổng riêng.
