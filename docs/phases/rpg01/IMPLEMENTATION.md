# RPG01-B01 — model thực thể

`RuntimeEntities` giữ entity NPC/vật thể riêng một bản đồ, ID bắt đầu bằng `dyn:`, kiểm tra asset từ allowlist (không đọc URL). CRUD không ghi vào Tiled. Đích tương tác và va chạm lấy cùng tọa độ/hiện diện; biết `visible`, `interactive`, `solid`, emotion và speech, nhưng chưa vẽ chúng.

Snapshot v1 giới hạn 64 entity, sắp ID ổn định, chứa experience/world, copy dữ liệu và chỉ thay toàn bộ sau khi validate thành công. Không thay đổi IndexedDB hoặc LocalStorage. Mô hình bảo vệ spawn, vùng quanh portal và ngăn collider động chồng nhau; khi tích hợp adapter cần kiểm tra vị trí người chơi đang đứng và tuyến đi thiết yếu trước khi thêm vật cản.

## B02 — thử nghiệm chợ Bắc Kinh

Tiểu Hà xuất hiện ở chợ. Nếu người chơi chủ động nói chuyện, túi giấy mới xuất hiện trong cùng cảnh. Nhặt túi làm túi biến mất và Tiểu Hà chuyển về vị trí cạnh quầy. Nói chuyện ở vị trí mới hoàn tất tình huống, dọn thực thể. Đây là tình huống thử nghiệm tiếng Việt, chưa cấp thêm từ vựng, đồ trong túi hoặc điểm thưởng. Không chặn cổng hay mở hộp thoại tự động. Trạng thái lưu riêng qua LocalStorage, version 1 và scope Bắc Kinh/chợ; dữ liệu lỗi quay về đầu, storage bị chặn vẫn chơi được trong phiên.

Phaser dùng cùng entity registry để lấy sprite, bóng, dấu tương tác, vùng chạm, tọa độ và collision. Cả phối cảnh lẫn isometric dùng một adapter. Va chạm của túi bị gỡ khi nhặt; nếu người chơi có save cũ đúng chỗ túi, túi không tạo vật cản dưới chân. Tên và lời thoại xuất hiện khi trỏ chuột/đến gần; giảm chuyển động thì không tween hiệu ứng xuất hiện. NPC đang đi tới được tra lại bằng ID, không dùng bản sao cũ. React Nearby chỉ nhận danh sách của bản đồ hiện tại.
