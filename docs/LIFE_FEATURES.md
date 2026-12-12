# Phạm vi Life trên trang chủ

Bảng này mô tả mã nguồn. Trạng thái phát hành được theo dõi riêng trong [các bước phê duyệt](APPROVAL_GATES.md). Hàm `resolveLifeEntry` chọn chế độ, sau đó `resolveLifeFeatures` xác định tính năng theo điểm đến, nghề và đường dẫn.

| Điều kiện | Tính năng mặc định |
| --- | --- |
| Trang chủ, kể cả khi có UTM, fbclid, gclid, msclkid, ttclid, gbraid hoặc wbraid | Tạo hoặc tiếp tục nhân vật Life. Tham số quảng cáo không đổi chế độ |
| Cả hai điểm đến | Chạm đồ vật có điểm tương tác để xem từ, câu mẫu, nghĩa và nghe bằng giọng trên thiết bị. Chạm ghế để đi tới và ngồi, chọn **Đứng dậy** hoặc di chuyển để rời ghế thường |
| Bắc Kinh | Đồng hồ, lịch làm việc, thay đồ ở tủ, lau bàn trà và ngồi gọi món tại nhà hàng. Thao tác trong căn hộ vẫn cần hợp đồng thuê phù hợp. Tại nhà hàng, dùng nút **Đứng dậy** trong bảng gọi món |
| Logistics tại Bắc Kinh | Kế hoạch cuộc sống, quan hệ với Tôn Mỹ, giỏ hàng nhiều loại, khay trứng, tủ thịt và bữa ăn ở căn hộ |
| Nhân viên văn phòng tại Bắc Kinh | Kế hoạch cuộc sống, quan hệ đồng nghiệp và xem lại câu chuyện văn phòng |
| Nhân viên dịch vụ, bán lẻ, nhà hàng và nhà máy | Hướng dẫn theo công việc khi đến nơi làm việc tương ứng ở Bắc Kinh |
| Sinh viên tại Bắc Kinh | Chọn **Đến điểm hẹn tân sinh viên** để mở lộ trình nhập học có vị trí lưu riêng |
| London | Hồ sơ và vị trí độc lập. Không áp dụng các tính năng riêng của Bắc Kinh |

Học liệu dùng chung lấy theo khu vực và đồ vật khi có mạng. Một số vật dụng có thêm câu đi kèm trong game, kể cả khi mất mạng. Chọn **Từ tiếp theo** khi thẻ có nhiều từ. Các thao tác ghi “mô phỏng” chỉ để luyện tập. Chế độ Du lịch giữ nguyên luồng học riêng.

## Các tùy chọn thử nghiệm

Các tùy chọn dưới đây sử dụng giá trị `preview`. Có thể thêm vào `/?mode=life&life=walk&destination=china` khi thử với nhân vật phù hợp. Một số hoạt động còn cần điều kiện về vị trí, giờ, nghề, ví hoặc tiến độ. Không bật đồng loạt các hoạt động này khi mở trang chủ.

| Nhóm | Tùy chọn và điều kiện |
| --- | --- |
| Quán ăn và cà phê | `life-bistro`, `life-cafe`. `life-cafe-evening` cần `life-cafe` |
| Ăn ở nhà hàng | `life-restaurant-companion` để dùng bữa cùng bạn. `life-restaurant-split` cần người đi cùng |
| Căn hộ | `life-home-care`, `life-home-laundry`, `life-home-repair`, `life-home-decor` |
| Tài chính | `life-weekly-pay`, `life-apartment-renewal`, `life-savings` cần đồng hồ |
| Vận động và liên lạc | `life-badminton`, `life-phone` cần đồng hồ. `life-home-checkin` cần điện thoại |
| Ghi đè khi thử | `life-market-food=mixed-preview` mở giỏ nhiều loại. Giá trị `preview` chỉ mở giỏ chuối. `life-home-meal`, `life-friendship`, `life-office-friendship` có thể bật riêng theo điều kiện của từng tính năng |

## Kiểm tra trước phát hành

Chạy `npm test`, `npm run lint`, `npm run build`, sau đó chạy `npx playwright test life-object-card life-default-entry life-standard-market life-backup j02-market-home-portals`. Hành trình nấu ăn khởi tạo sẵn ví và hợp đồng thuê nhà để kiểm tra phần từ lúc vào chợ đến khi dọn bếp. Test dùng Chromium với hai kích thước màn hình. Cần kiểm tra riêng trên iPhone và Android thật, bao gồm lặp lại hành trình, hiệu năng duy trì, đọc tiếng Trung, khôi phục tệp và mở lại PWA khi mất mạng.

Bản sao lưu dùng danh sách khóa Life theo điểm đến. Khi thêm loại tiến độ, kiểm tra `life-backup.ts` và bổ sung test chuyển thiết bị. Đồng bộ tài khoản trực tuyến chưa bật.
