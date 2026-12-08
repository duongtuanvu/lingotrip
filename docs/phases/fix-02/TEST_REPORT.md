# FIX-02 · Giữ hồ sơ dài, phạm vi học liệu, Sổ từ xuyên khu

- Hồ sơ cũ có hơn 120 cuộc gặp không còn bị đặt lại; bảo toàn ID, vị trí, thiết lập và tiến độ. API đồng bộ vẫn giữ giới hạn kích thước riêng.
- NPC/vật thể tải đúng nhóm công bố và các tham chiếu, thay vì toàn bộ bản đồ. Khu có hơn 48 revision tổng cộng vẫn phục vụ được các điểm riêng hợp lệ. Không đổi kiểu dữ liệu lưu hoặc mở duyệt/ký.
- Sổ từ dùng danh mục công bố phân trang và chỉ lọc các mục đã gặp ngay trong máy. Không gửi ID từ đã gặp, trạng thái hay lịch sử cá nhân lên Worker. Không hiển thị nội dung thu hồi hoặc dữ liệu cũ khi mất mạng.
- Giới hạn còn lại: một nhóm độc lập hoặc một mục có chuỗi tham chiếu quá 48 revision không được tải; chia bài lớn theo điểm. Bản này chưa thêm từ/audio.

| Kiểm thử local | Kết quả |
| --- | --- |
| Typecheck, ESLint, build | PASS |
| Unit/integration | PASS 33/33 |
| Playwright Chromium desktop/mobile | PASS 30/30 |
| Playwright qua Worker local thật | PASS 8/8 |

Các test bao gồm reload với 150 cuộc gặp, đủ 22 điểm hiện có, một khu tổng hợp vượt 48 revision, phân trang đủ 71 từ, lưu ở sân bay rồi mở ở ga metro, và revalidate sau mất mạng/thu hồi. Không merge hoặc deploy.
