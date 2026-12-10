# Modern Street · Người đi bộ

Nhân vật nữ chibi trưởng thành dùng lại tạo hình gốc của LingoTrip. Blender
dựng 6 khung bước đi và một tư thế đứng riêng cho mỗi hướng SE/NW. Không
lật ảnh để giả hướng và không kéo sprite đứng trên sàn. Camera 45°/30°
giữ cùng phép chiếu World; gốc chân (136; 247,2053) ở mỗi khung 272×304,
dùng cùng tỉ lệ của mẫu nhân vật trong game. Quy luật stance của
`directional-walk/walk-cycle.py` giữ chân chạm sàn liên tục trong mô hình;
chưa đo trượt chân theo từng ảnh trong trình duyệt.

Tạo lại từ thư mục gốc, với Blender CPU và Pillow:

```sh
blender -b --factory-startup --python tools/visual-lab/authoring/street-stroller/render.py -- /tmp/lingo-stroller
python tools/visual-lab/authoring/street-stroller/pack.py /tmp/lingo-stroller
node tools/visual-lab/validate-visual-assets.mjs tools/visual-lab/packs/street-stroller/manifest.json > tools/visual-lab/packs/street-stroller/validated.json
```

Hai texture WebP alpha tổng 74.052 byte, chỉ được tải trong map Street
của Lab; không có dịch vụ sinh tài nguyên lúc chơi. Chỉ là người qua đường
nền: có tuyến vỉa hè thực nhưng không nhận lời thoại/nhiệm vụ, không đổi
save, không phải vật cản người chơi. Dừng bằng **Cài đặt → Người đi bộ
trên phố → Dừng** hoặc chế độ giảm chuyển động của thiết bị.
