# RPG04-B01 — Compiler và máy trạng thái sự kiện

- Dữ liệu khai báo phiên bản, hành trình, bản đồ, vị trí đầu graph, cờ tiên quyết, cooldown, actor động, step và resource. Kiểm tra node lạc, loop, branch sai đích, asset/exercise/item thiếu, actor dùng trước khi xuất hiện hoặc xuất hiện lặp, điểm đứng gần cổng/không tới được. Chỉ actor của event được spawn/move/despawn; không xóa NPC/portal tĩnh.
- Proposed → Validated → Scheduled → Running/Waiting → Completed hoặc Cancelled → Cleanup. Giới hạn số node/journal; hoãn khi sai bản đồ, đang bận, thiếu cờ hoặc chưa hết cooldown. `wait` dùng tín hiệu tương tác/câu đúng; `branch` dùng cờ snapshot; không gọi mã từ dữ liệu.
- Step hiện có: spawn/despawn/move, speak, set-flag, grant-item; host nhận effect có ID ổn định và phải xác nhận đúng receipt thì cursor mới đi tiếp. Cleanup chỉ liệt kê actor do event sở hữu, có receipt riêng. Host sẽ dùng ledger inventory để áp dụng hiệu ứng/reward idempotent. B01 chưa ghi vật phẩm thật hay nối Phaser.
- Snapshot khóa phiên/hành trình/bản đồ/định nghĩa versioned và journal lệnh chấp nhận. Restore tái dựng vị trí và effect còn chờ từ journal, không thực thi hiệu ứng bên ngoài. Không chấp nhận nhảy tới node tùy ý hoặc load định nghĩa đã đổi.

## B02 — Thẻ thử trái cây ở chợ

Định nghĩa `content/events/beijing/market-tasting.json` có actor, resource và các node khai báo. Khi người chơi chủ động mở **Bàn thử vị trái cây**, event `PLAYER_INTERACT` trên bus kích hoạt máy trạng thái. Thẻ mới xuất hiện trong cùng thế giới qua registry/sprite/hitbox/Nearby hiện có; không tự bật hộp thoại thứ hai. Chạm vào thẻ mở nội dung, đồng thời gỡ thực thể đúng một lần. Tải lại ở giữa khôi phục thẻ; rời chợ trước khi đọc dọn prop và có thể quay lại hỏi. Hành trình khác không nhận event. Adapter dùng effect/receipt để spawn và cleanup, không thực thi mã từ JSON; không thay đổi số dư hoặc học liệu đã xuất bản.
