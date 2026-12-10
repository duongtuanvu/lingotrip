# I12-B01 · Chuyển từ thứ Sáu sang thứ Bảy

Phạm vi kỹ thuật của bản thử Life Bắc Kinh. Bắt đầu từ main sau I11-B02, [PR #369](https://github.com/duongtuanvu/lingotrip/pull/369), `54f2e2a`. Batch này thêm kiểm thử và hồ sơ, không thay đổi gameplay hoặc dữ liệu production.

1. **Văn phòng:** Một hồ sơ Life gặp Lý Mai trong ca, mở bàn giao thật, hủy lần chờ đầu tiên rồi xác nhận kết thúc ca, đi qua cửa thật ra phố, thấy nơi làm vẫn mở sau giờ của người chơi rồi đóng lúc 17:00. Sang thứ Bảy và tải lại, hồ sơ vẫn ở đúng vị trí; có thể vào xem văn phòng nhưng không có hoạt động ca làm. Ví, nguồn nghề và Travel không đổi.
2. **Đông Trực Môn:** Từ lịch chiều tối thứ Sáu, ghim chuyến 23:00 trên bảng thật, sang thứ Bảy 00:10 và tải lại, gặp Hà để đọc lựa chọn giờ đi tiếp, chọn bỏ qua và tải lại. Chuyến đã ghim giữ đúng ngày gốc, trạng thái bỏ qua giữ riêng; không thu tiền, đổi hồ sơ hay Travel.

Các thao tác sau bố trí fixture đều qua điều khiển thật của ứng dụng. Đây là hai đường kiểm thử riêng; chưa chứng minh một lượt xuyên suốt văn phòng → về nhà nghỉ → Bắc Hải. I12 vẫn chưa hoàn thành.

## Trình duyệt và phạm vi còn lại

4/4 Chromium đạt: mỗi luồng một lần trên desktop và một lần trên mobile mô phỏng 375 px. ESLint và Prettier theo phạm vi đạt. WebKit Linux là kiểm thử kỹ thuật, không thay thế máy iPhone hoặc Android thật. Không chạy lại toàn bộ regression main chỉ vì thêm bài test.

Ảnh chụp từ phiên kiểm thử:

- Văn phòng ngày nghỉ: [desktop](office-closed-saturday-desktop.webp), [375 px](office-closed-saturday-mobile.webp).
- Hỏi chuyến kế tiếp ở ga: [desktop](after-midnight-station-desktop.webp), [375 px](after-midnight-station-mobile.webp).
