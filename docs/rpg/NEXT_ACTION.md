# Điểm nối phiên

1. Kiểm tra latest main, PR mở và `docs/rpg/PROGRESS.md`. RPG01-B02 đã merge qua #40 ở `fe2b2e6`; RPG02-B01 đã merge qua #41 ở `dae135f`.
2. Kiểm tra GitHub Actions và merge nhánh `feature/rpg02-b02-inventory-pickup-ui` khi các check xanh và quyền cho phép. B02 đưa vòng nhặt, giữ và giao túi giấy vào game thật, không thay D1 hoặc bật đồng bộ.
3. Tách `feature/rpg03-b01-typed-event-bus` từ main sau merge. Thêm kiểu event theo journey/world/session, dedupe và lịch sử bounded; seed tái lập. Nối các hành vi người chơi và học mà không phát trạng thái trên mỗi frame. Tiếp tục snapshot và cleanup sau kiểm thử.
4. Các màn cửa hàng/thả/dùng không thuộc UI pilot B02; engine đã có giao dịch. Khi tác vụ cần chúng, bổ sung bằng API kho hiện hữu thay vì nhân đôi logic.
