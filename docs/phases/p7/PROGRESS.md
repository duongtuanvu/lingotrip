# P7: Thế giới sống động hơn

- Giữ bố cục 2.5D, ảnh nền Bắc Kinh hiện đại và sàn có phối cảnh đã chốt. Thêm ánh sáng nhẹ theo khu, không bắt sự kiện chạm; hiệu ứng động ở sân/ngõ tắt khi bật giảm chuyển động hoặc theo cài đặt thiết bị.
- Thêm sáu đồ vật tương tác tại nhà hàng, khách sạn và cửa hàng tiện lợi: quầy nhận món, bàn cốc trà, chỗ ngồi chờ, khay thẻ phòng, kệ nước và khay hóa đơn. Có gợi ý học tại từng điểm. Một số NPC có lời dẫn ngắn để người học biết nên hỏi gì; nhiệm vụ và hội thoại cũ giữ nguyên.
- Tạo bốn âm nền mô phỏng: đường phố, sân/ngõ, hàng ăn và trong nhà. Không dùng bản thu người dân hay tiếng nói. Nút **Âm nền** mặc định tắt. Khi bật, âm nền tạm dừng trong hộp thoại hoặc khi tab không hiển thị. Các tệp không nằm trong danh sách tải trước của service worker. Chương trình tạo lại MP3: `python scripts/synthesize-city-ambience.py` (NumPy và FFmpeg).
- Camera màn hẹp giữ yên khi nhân vật dịch chuyển ngang rất ít; camera vẫn theo nhân vật khi đi xa. Cần điều khiển cảm ứng có vùng trung tính để giảm rung khi ngón tay ở gần tâm.

Không thay số lượng từ/vật thể học P2, không đổi dữ liệu nhiệm vụ hoặc cơ sở dữ liệu. Chưa thử điện thoại thật. Không merge hoặc deploy.

## Kiểm thử

- Unit test xác nhận cả sáu điểm mới đi bộ tới được, các khu trỏ tới tệp âm thanh hợp lệ, vùng trung tính cần điều khiển và điều kiện ổn định camera.
- Playwright mở điểm ở ba không gian thật, thử phát âm nền và tạm dừng trong hộp thoại. Kiểm tra trên Chromium desktop và viewport mobile 320 px.

## Chi phí tải đo trên build local

Bốn vòng âm nền dài khoảng 12 giây/tệp, tổng 242.276 byte. Mỗi lần bật chỉ yêu cầu tệp của khu hiện tại. So với bản P5 trên cùng máy build, gói JS khởi động gzip tăng khoảng 1,6 KiB và CSS gzip tăng khoảng 0,3 KiB. Các con số này không phải benchmark FPS hoặc dung lượng RAM trên điện thoại thật.
