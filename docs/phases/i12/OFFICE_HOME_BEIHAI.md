# I12-B02 · Từ ca thứ Sáu tới Bắc Hải sáng thứ Bảy

Phạm vi bản thử Life Bắc Kinh, cùng một hồ sơ đã lưu. Kiểm thử không ghi dữ liệu giả sau khi bộ dữ liệu khởi tạo đã được nạp. Bài tích hợp chỉ dùng thao tác đang có trong bản chơi.

- Thứ Sáu: bắt gặp Lý Mai đang làm việc, xem rồi rời tương tác bàn giao; hủy lần chờ đầu, sau đó xác nhận qua mốc hết ca; ra cửa thật, phân biệt giờ của người chơi và giờ mở của văn phòng.
- Về căn hộ: đi tới cửa vào thật, tương tác với giường, chọn nghỉ đến sáng, tải lại trong căn hộ và giữ hợp đồng thuê cũ.
- Thứ Bảy: đi từ căn hộ ra phố và qua cổng công viên thật; mở lời mời đúng giờ, quan sát Marta rời chỗ đứng, đi tới điểm ngắm hồ và xác nhận khi cả hai đã có mặt.
- Ví, hồ sơ nhân vật, nghề và Travel nằm riêng; không phát sinh thu nhập hay phần thưởng từ buổi đi dạo.

Bài qua nửa đêm ở Đông Trực Môn được tách khỏi bảng đếm giờ thụ động và cho thời gian chờ đúng với đường đi bộ tới nhân viên Hà trên WebKit. Không thay đổi hành vi game.

Chưa nghiệm thu Phase I ở đây: kiểm tra giới hạn màn hình, kết hợp đầy đủ những luồng NPC khác, hiệu năng và bằng chứng trước khi phát hành thuộc các bước tách riêng. Không deploy.

## Bằng chứng

Runtime đối chiếu với `main` [#370](https://github.com/duongtuanvu/lingotrip/pull/370), `29257f2` (runtime không đổi từ #369 `54f2e2a`).

- Hành trình liên tục: Chromium desktop 46,8 s và 375 px mô phỏng 43,9 s, 2/2 đạt; số thời gian này là thời lượng bài test, không phải FPS hay chỉ tiêu hiệu năng.
- Luồng lỡ tàu với bộ chọn và thời gian chờ đã sửa: WebKit Linux WPE 26.0 desktop và 375 px, 2/2 đạt. Các phép xác minh vẫn giữ nguyên; không cần bấm lại Hà.
- Bắc Hải và Đông Trực Môn: 8/8 bài Chromium theo phạm vi ở 320×700 và 812×375 ngang. Phép chạm là mô phỏng.
- Smoke offline WebKit Linux 375 px: máy chủ local tắt thật, kết nối bị từ chối, tải lại vẫn mở app qua service worker; bản HTML đã cache trả 200 và không phải redirect. Đây không phải kiểm thử thiết bị thật.
- Typecheck, ESLint và Prettier đạt.

Ảnh Playwright:

- Căn hộ thứ Bảy sau khi tải lại: [desktop](apartment-saturday-after-reload-desktop.webp), [375 px](apartment-saturday-after-reload-mobile.webp).
- Cùng hồ sơ hoàn thành ở Bắc Hải: [desktop](office-home-beihai-saturday-desktop.webp), [375 px](office-home-beihai-saturday-mobile.webp).
