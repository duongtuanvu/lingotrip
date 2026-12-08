# Tiến độ Language Quality

- L0: pack Anh/Trung/Hàn, mô hình version/lifecycle, schema runtime, migration D1 thêm bảng, chuyển 71 mục cũ thành 142 revision nháp. Không sửa save và đồ họa.
- L1, L2, L3: theo [roadmap](ROADMAP.md). Không bật xuất bản hoặc gán approval thủ công.

- L1: registry nguồn Anh/Trung/Hàn và điều kiện bản quyền; import JSON/CSV/XML vào kho nháp cục bộ, có checksum, dedup, version và rollback. Không tải từ điển hàng loạt; nguồn tiếng Hàn chưa xác minh quyền nhập bị khóa.

- L3: chuyển luồng đọc của game sang manifest qua API; dữ liệu draft không vào frontend bundle. Giữ gameplay và đồ họa. Đang ở mốc kỹ thuật, chưa có bài được chuyên gia phê duyệt. Tiếp theo: gói bài sân bay nhỏ, chuẩn bị checklist thẩm định.
