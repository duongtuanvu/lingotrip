# Studio · Trang phục công sở nam

Bản phối dùng nhân vật nam trưởng thành nguyên bản, giữ nguyên đầu, tóc,
biểu cảm trung tính, tỷ lệ và tư thế đứng. Blender thay hình khối trang
phục: thân blazer có ve gập, cổ sơ mi, cà vạt, khăn túi, hàng cúc, tay áo
có cổ tay sơ mi và giày da buộc dây. Không thay đổi nhân vật trong game.

| Nhân vật | Trang phục                      | Tóc                 | Góc nhìn và biểu cảm         | Bước đi                  |
| -------- | ------------------------------- | ------------------- | ---------------------------- | ------------------------ |
| Nam      | Áo khoác thường ngày            | Tóc ngắn nguyên bản | Góc 3/4, biểu cảm trung tính | Có, 6 khung hình hiện có |
| Nam      | Blazer, sơ mi và cà vạt công sở | Cùng kiểu tóc       | Cùng góc và biểu cảm         | Chưa có; chỉ tư thế đứng |

Bộ nữ và nhân viên tòa nhà không đổi. Studio không lưu lựa chọn. Mỗi ảnh
chỉ được trình duyệt tải khi cần, không có dịch vụ bên ngoài lúc chơi.

Tái tạo từ thư mục gốc bằng Blender CPU và Pillow, không cần mạng:

```sh
blender -b --factory-startup --python tools/visual-lab/authoring/studio-male-wardrobe/render.py -- /tmp/lingo-male-study
python tools/visual-lab/authoring/studio-male-wardrobe/pack.py /tmp/lingo-male-study
```

Camera orthographic có góc nâng 39°, góc phương vị 28°, khung
272 × 304 như ảnh thường ngày. Neo mặt (121,29; 114,58) và neo sàn
(136; 240,37), tính bằng phép chiếu Blender. Bộ kiểm định đối chiếu vùng
alpha của đầu với ảnh thường ngày và kiểm tra WebP giữ nguyên toàn bộ alpha PNG.
