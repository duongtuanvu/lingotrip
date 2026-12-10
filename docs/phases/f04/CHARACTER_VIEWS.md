# F04: Xem bộ đồ từ nhiều góc

Trong **Tóc và trang phục**, chọn **Góc xem nhân vật** để xem chân dung hoặc năm góc của sprite thật: chính diện, chéo trước, ngang, chéo sau và từ sau. Dùng lại tám bộ sprite đã đóng gói trong F03. Không thêm ảnh, không thay dữ liệu lưu và không áp dụng lên NPC hay hành trình cũ.

Nếu sprite không tải được hoặc sai kích thước, hiện chân dung và giữ lựa chọn. Nếu chân dung cũng không có, dùng ảnh cơ bản rồi hiện thông báo nếu không thể tải cả hai. Góc xem chỉ là lựa chọn trình bày, không được lưu vào hồ sơ.

## Bằng chứng

- Build sản phẩm, TypeScript, ESLint và Prettier theo phạm vi.
- 8 Node kiểm tra các lựa chọn tóc/trang phục, portrait và bộ sprite.
- 8 Chromium desktop/375 px: cả tám bộ và năm góc hiển thị đúng hàng trên sprite; lưu và tải lại ở Bắc Kinh/London; lỗi ảnh không chặn lưu; hồ sơ hành trình cũ giữ nguyên.
- Chưa kiểm tra trên thiết bị thật. Không mở Phase G hoặc phát hành thủ công.
