# Cố Cung: mặt sân và cảnh chung phối cảnh

## Phạm vi

- Dùng sân lát gạch trong ảnh chibi làm mặt sân chơi, không vẽ nền isometric đè lên.
- Phép chiếu thuận/nghịch đặt nhân vật, Hứa Lan, bảng và lối về Bắc Hải lên cùng mặt sân. Tọa độ lưu, ID và hệ thống học liệu không đổi.
- Camera ngang theo nhân vật ở viewport hẹp; nhân vật và bóng co giãn theo chiều sâu. Không phải mô hình 3D thời gian thực.
- Khôi phục trình vẽ cũ khi ảnh Cố Cung tải lỗi. Các khu khác giữ nguyên. Không gồm PR #17, FIX-02, merge hoặc deploy.

## Kết quả local

| Kiểm tra | Kết quả |
| --- | --- |
| Typecheck, lint, format, content validation và production build | PASS |
| Unit/integration qua `npm test` | PASS, 29/29 |
| Playwright Chromium desktop và mobile 375 px | PASS, 28/28 |
| Chạm mặt sân, click/chạm Hứa Lan, đổi Nam/Nữ, về Bắc Hải, quay lại, thiếu ảnh | PASS (đã tính trong bộ Playwright) |
| Điện thoại thật | UNVERIFIED |

Playwright Chromium trên Cloud Computer: một lượt di chuyển khoảng 1,4 s mỗi viewport, trung bình 60 callback requestAnimationFrame/giây ở desktop 1440×900 và mobile giả lập 375×812. Đây là đo nhịp trình duyệt trong môi trường thử, không phải FPS thiết bị thật.
