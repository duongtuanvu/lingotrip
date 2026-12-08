# Vấn đề đang mở

- Regression tọa độ chạm trên Cố Cung 375 px: theo dõi PR #37. Không coi test cũ trên branch trước là bằng chứng cho main mới.
- Online/offline có phạm vi khác nhau: âm nền không precache; nội dung API dùng fallback đã xuất bản theo thiết kế, cần kiểm lại mỗi khi đổi cơ chế caching.
- Dữ liệu/version người chơi hiện nhiều khóa; phải kiểm thử migration trước RPG02/RPG03.
- Chưa có chứng cứ test thiết bị thật hoặc production cho snapshot audit này.
