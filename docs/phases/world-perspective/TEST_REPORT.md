# Phối cảnh chibi cho 12 khu

- Mở rộng hướng đã chốt ở PR #18 cho 10 khu Bắc Kinh và 2 khu hướng dẫn. Mỗi tranh có hành lang đi bộ được hiệu chỉnh riêng theo mặt sàn, vỉa hè hoặc sân lát gạch thực sự trong hình.
- Dùng cùng phép chiếu thuận/nghịch cho nhân vật Nam/Nữ, NPC, bảng, lối đi và điểm chạm. Không đặt khối isometric lên tranh. Sơ đồ nhỏ nhìn từ trên xuống. Khi thiếu ảnh, quay lại cách vẽ isometric để vẫn chơi được.
- Không đổi ID, tọa độ Tiled, lưu tiến độ, điểm học, route hay API. Khách mới dùng nhân vật chibi Nữ mặc định, khách cũ giữ trang phục.
- 11 tranh chibi dùng lại từ đợt chuẩn bị mỹ thuật, không lấy lớp ghép nền hoặc code của PR #17. Khoảng 850 KiB ảnh thêm trong bộ offline; engine chỉ giữ texture giải mã của cảnh hiện tại.

## Kiểm thử local

| Hạng mục | Kết quả |
| --- | --- |
| Lint, production build và typecheck | PASS |
| Unit/integration | 29/29 PASS |
| Playwright Chromium desktop và mobile 375 px | 28/28 PASS |
| Chuyển và render 10 khu Bắc Kinh, 2 khu hướng dẫn; chạm sân/NPC, giữ hồ sơ và nạp offline | PASS |
| Ảnh chụp 12 cảnh ở cả desktop và mobile, không có cuộn ngang ngoài khung | PASS |
| Điện thoại thật hoặc Safari | UNVERIFIED |

Các ảnh là ảnh chụp canvas chạy trong game, không phải ảnh thiết kế tĩnh. Không merge hoặc deploy.
