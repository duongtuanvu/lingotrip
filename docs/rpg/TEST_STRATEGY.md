# Kiểm thử RPG

1. Đọc scripts/workflow trên main; Node 24, npm ci, typecheck/lint/format/validate, npm test và build. Chạy D1 local, integration, Playwright khách và Worker. Không tắt assertion hoặc triệt tiêu bài test lỗi để qua CI.
2. RPG01: ID đụng, spawn/move/update/despawn phiên bản, hủy target/navigation khi xóa, collision và depth; cả camera phối cảnh và isometric. Desktop lẫn 375 px, tap sàn phải đến đúng đích, tap NPC/vật phải mở đúng nội dung, đóng Khám phá hủy đường cũ, reduced motion không làm mất chức năng.
3. RPG02–08: migration save cũ/hỏng, replay seed, giới hạn reward/stack/tiền, chạy/đi ra/vào map, load lại giữa sự kiện, lỗi tham chiếu/asset/cổng, cooldown, cleanup và không tràn lịch sử. Nhiệm vụ thủ tục chạy nhiều seed, kiểm tra reachable, ngữ pháp, completion path và hủy.
4. RPG09–14: test dữ liệu chuẩn và golden answer với thay thế hợp lệ; proof mastery chỉ từ evidence; ôn không đổi lịch cũ; director chọn khác với input khác nhưng lặp lại đúng cùng input, không ngắt đánh giá. E2E ít nhất một tuyến có lựa chọn, thử thách, kết thúc và hồi phục sau lỗi.
5. RPG15–16: ma trận locale, mobile portrait/landscape, bàn phím/touch, zoom/camera, giảm chuyển động, offline cold/warm minh bạch, DB migration, đo thời gian frame, tải, cache, bộ nhớ và cleanup. Ghi đúng trình duyệt/viewport; giả lập không phải điện thoại thật. Không tuyên bố production khi chưa xác minh.
