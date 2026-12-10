# Studio · Đồng phục phục vụ quán cà phê

Một bản phối tĩnh ở góc 3/4 của nhân vật nữ trưởng thành nguyên bản.
Sơ mi màu ngà, tạp dề canvas xanh trầm, túi kép may chỉ, dây vai da, khóa
màu đồng và bảng tên không thương hiệu đều là hình khối Blender. Kiểu tóc
búi thấp là lọn xoắn mới; không dùng lại tóc buộc cao rồi đổi màu. Giữ
nguyên hình dáng khuôn mặt, biểu cảm, tỷ lệ cơ thể và tư thế đứng.

Camera 28°/39°, orthographic 2,62 và khung 272 × 304 dùng cùng cài đặt
Studio. Neo sàn (136; 240,37) và neo mặt (121,29; 114,58) giữ nguyên bằng
phép chiếu Blender. WebP 7.282 byte giữ nguyên alpha ảnh nguồn, không cắt
nội dung. Studio chỉ cho chọn bản phối hoàn chỉnh; không đưa góc nhìn,
tóc thay thế hoặc chuyển động chưa có tài nguyên.

Tái tạo từ thư mục gốc bằng Blender CPU và Pillow, không dùng mạng:

```sh
blender -b --factory-startup --python tools/visual-lab/authoring/studio-hospitality/render.py -- /tmp/lingo-hospitality
python tools/visual-lab/authoring/studio-hospitality/pack.py /tmp/lingo-hospitality
```
