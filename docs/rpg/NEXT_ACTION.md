# Điểm nối phiên

1. Kiểm tra main, PR đang mở, check và `docs/rpg/PROGRESS.md`. Reference khởi đầu: `1d6952687672d1f60d931745f557abd504a48ddd`; không dùng SHA này như điểm tách cố định.
2. Gộp RPG00 chỉ khi CI xanh và quyền checkout/merge cho phép. PR #37 là hồi quy Cố Cung phạm vi riêng; kiểm tra phiên bản sửa có vào main và tất cả suite chạy.
3. Khi đủ tiền đề, tách `feature/rpg01-b01-entity-registry` từ main mới. Xây lớp phủ động không sửa map Tiled; ID stable, validation, snapshots, unit tests cho spawn/update/move/despawn và state tách journey.
4. Tiếp theo: adapter Phaser phối cảnh/isometric và vòng đời UI/collision/navigation. Chưa đánh dấu RPG01 hoàn thành cho tới khi màn chơi có spawn → đi tới → tương tác → xóa cả desktop/mobile, reload và reduced motion.
5. Không tạo nhánh sau từ nhánh trước. Nếu CI lỗi, cập nhật PR hiện tại; nếu merge bị chặn, ghi lý do và chỉ xử lý phần độc lập.
