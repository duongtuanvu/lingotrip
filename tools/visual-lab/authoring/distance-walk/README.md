# D04 · Thử nghiệm chân trụ theo quãng đường

Một mẫu đi bộ nam, nguyên bản Blender. Tính pha theo **quãng đường thực sự**
thay vì thời gian trôi qua, không tăng pha khi đứng im. Gốc nhân vật tiến theo
−Y; trong nửa chu kỳ chân trụ dịch theo +Y đúng với quãng đường gốc tiến, giữ
nguyên vị trí chân trong thế giới liên tục. Nửa chu kỳ còn lại mới nhấc chân
và kéo về trước. Mỗi thời điểm có ít nhất một chân trụ; hai chân trao nhau
ở điểm chạm đất. Bước thử 0,8 m là tham số đồ họa, không sửa tốc độ gameplay.

Bốn test Python PASS: chân trụ không trôi theo tọa độ mô hình ở ba độ dài
bước; không nhấc cả hai chân cùng lúc; liên tục khi giao chân và lặp; đứng im
không tăng pha. Blender 4.3.2 CPU/Cycles render sáu ảnh RGBA riêng ở 39°/64°;
giữ alpha trong WebP, 6 khung 272×304, atlas 816×608 / 30.702 byte. Kích thước
và hashes: [measurements.json](measurements.json). Xem
[bảng khung](distance-walk-frames.jpg) và [atlas](distance-walk.webp).

**Chưa phải hoạt ảnh gameplay.** Bài test mô hình không chứng minh hết trượt
chân sau khi lấy mẫu sáu khung hoặc ở hướng khác. Lab cần clock theo quãng
đường, cùng tỷ lệ nhân vật/mặt sàn và bóng tiếp xúc, idle khi chặn đường, đổi
hướng tự nhiên, ghi video và kiểm tra chân trụ desktop/375px. Chưa có
run/sit/work, không thay asset mặc định và không mở Gate 1.

```sh
python test-walk-cycle.py
blender -b -t 2 --python render-distance-walk.py -- walk
python pack-distance-walk.py  # Pillow
```
