# RPG01-B01 — model thực thể

`RuntimeEntities` giữ entity NPC/vật thể riêng một bản đồ, ID bắt đầu bằng `dyn:`, kiểm tra asset từ allowlist (không đọc URL). CRUD không ghi vào Tiled. Đích tương tác và va chạm lấy cùng tọa độ/hiện diện; biết `visible`, `interactive`, `solid`, emotion và speech, nhưng chưa vẽ chúng.

Snapshot v1 giới hạn 64 entity, sắp ID ổn định, chứa experience/world, copy dữ liệu và chỉ thay toàn bộ sau khi validate thành công. Không thay đổi IndexedDB hoặc LocalStorage. Mô hình bảo vệ spawn, vùng quanh portal và ngăn collider động chồng nhau; khi tích hợp adapter cần kiểm tra vị trí người chơi đang đứng và tuyến đi thiết yếu trước khi thêm vật cản.
