# D02 · Góc nhìn và biểu cảm trong Studio

Một nhân vật nữ, tóc buộc cao, áo blazer: **thư thái, mỉm cười,
ngạc nhiên** và hai camera orthographic thật (+28° / −42°, elevation 39°).
Mắt, miệng, lông mày và camera là hình học Blender; không dùng lật CSS.
Mẫu trung tính dùng lại texture từ wardrobe; 5 asset RGBA mới tổng
34.158 byte. [Bảng cận mặt](studio-faces-contact.jpg) và
[thông số/hash](studio-faces-evidence.json) là render, không phải gameplay.

Select chỉ hiện khi mẫu hỗ trợ; đổi tóc/áo không xóa lựa chọn phối đồ.
Không lưu dữ liệu. Chưa có xoay tự do, biểu cảm cho các phối đồ khác
hoặc chuyển động khuôn mặt. 10/10 ca Chromium desktop/375px và build/type
với trang riêng, không phải Safari/iPhone thật hoặc Gate 1.

Tái tạo cục bộ: `blender -b --factory-startup --python render-studio-faces.py`,
rồi `python pack-studio-faces.py` với Pillow và font DejaVu. Render đầu ra
ở `renders/`, không sửa texture được tích hợp sẵn.
