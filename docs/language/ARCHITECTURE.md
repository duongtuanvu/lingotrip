# Language Engine

`packages/language` độc lập với Phaser, React và Worker. Pack version xác định locale, biến thể, chương trình, chủ đề, mục tiêu và quy tắc biên tập. Revision bất biến, trạng thái/review/kết quả kiểm tra tách riêng. Game dùng ID; không đặt công thức ngôn ngữ trong Scene.

D1 migration 0002 chỉ thêm bảng, không thay đổi lưu game. Nội dung được author offline trước; đường đọc public sẽ chỉ lấy manifest đã qua gate. Không có API ghi nội dung từ trình duyệt. Thiết kế bản phát hành theo ngôn ngữ/cảnh và phiên bản để tránh tải các gói tiếng khác. Chưa tuyên bố đã hoàn thành cơ chế cache hoặc thu hồi tại L0.

Nội dung hiện tại đang chuyển từ dữ liệu cũ; phần P2 không được phát hành production trước khi có gate L2 và chuyển đổi L3.
