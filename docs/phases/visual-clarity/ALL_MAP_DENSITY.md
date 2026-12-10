# Canvas và nhãn 3× trên toàn bộ map

Áp dụng chung ở renderer phân lớp, không sao chép thuật toán trên từng map. Khung nhìn và tọa độ click/chạm giữ theo pixel CSS; Canvas và chữ Phaser tăng độ phân giải ảnh vẽ cùng mức: gồm nhãn nổi, biển chỉ dẫn động và chữ trong vật thể như cân hoặc nhãn gói hàng. Không đổi màu, ảnh nguồn, tỷ lệ nhân vật, lối đi, collision, ID hoặc dữ liệu lưu.

- Màn hình DPR ≥3 có thể vẽ 3× mỗi chiều khi tổng kích thước ảnh vẽ không vượt 2.500.000 pixel. Màn DPR ≥2 hoặc khung lớn hơn có thể dùng 2×; nếu vẫn vượt ngưỡng, dùng 1×.
- Chế độ renderer Classic/Perspective giữ 1×; mọi map mặc định dùng renderer phân lớp. `?canvas-density=1` giữ 1× để đối chiếu hoặc xử lý tương thích mà không đổi renderer phân lớp.
- Màn hình mở game ở DPR1 giữ cách thay kích thước sẵn có của Phaser. Khi đã mở trên DPR cao, thay kích thước/camera tiếp tục tuân theo ngưỡng pixel. Nếu chuyển từ màn DPR1 sang DPR cao trong phiên desktop, tải lại trang để chọn chế độ mới.
- Nội dung chữ in sẵn trong hình không được thay bằng chữ động. Không dùng ngưỡng pixel như một số đo FPS, pin hoặc bộ nhớ thiết bị.

## Ba nhóm kiểm thử

1. **Nội thất Bắc Kinh và căn hộ Life:** hotel, hotel-guest-room, restaurant, convenience, beijing-life-apartment.
2. **Hướng dẫn, sân bay và giao thông:** courtyard, station, pek-arrivals, dongzhimen, dongzhimen-train-vestibule.
3. **Không gian công cộng và London:** market, dongcheng, hutong, beihai, palace, london-tube, london-cafe.

Tổng 16 khu vực Travel + 1 căn hộ Life. Kiểm tra Canvas thật, kích thước hiển thị, mức vẽ chữ và đóng vai trò của nhóm bảo vệ resize/giới hạn. Các ca hành vi chọn điểm trong khoang tàu/căn hộ và đi qua ngưỡng quán cà phê tránh chỉ xác minh thuộc tính hoặc ảnh tĩnh.

## Kết quả trên bản ứng viên

- Nền ghép: main H09 `f48abe6`. TypeScript, lint, schema nội dung, build Vite và gói offline đều đạt; 12/12 bài test Node theo phạm vi.
- Chromium 375 px giả lập, DPR 3: 19/19, gồm đủ 17 khu vực đạt cả Canvas và chữ 3×, ép 1×, chuyển viewport 375→390 px và tự hạ/khôi phục 3×→2×→1×→3×. Hai ca hồi quy riêng London (đi qua ngưỡng cửa và lưu/tải offline) cùng đạt.
- WebKit Linux 375 px giả lập, DPR 3: 7/7 ca độ nét chọn lọc, cộng một ca đi qua ngưỡng cửa London. Ca London dùng `context.setOffline(true)` lỗi nội bộ ngay tại `page.reload()` ở cả H09 gốc và bản ứng viên; không tính đạt và không sửa hoặc bỏ qua assertion.
- Không chạy lại toàn bộ hồi quy main, không xác nhận iPhone thật, FPS, pin, GitHub Actions hay bản production.
