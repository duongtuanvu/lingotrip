# D02 · Hai kiểu tóc, hai trang phục

Cùng một nhân vật nữ trưởng thành, giữ nguyên mặt, dáng đứng, camera và điểm
neo. Tóc buộc cao có đuôi tóc nhô ra, tóc bob thả tới hàm; blazer có ve,
cúc, bomber có khóa kéo và túi đắp. Thay đổi cả hình dáng, không chỉ đổi màu.

Bốn WebP, 29.078 byte, 272×304, giữ nguyên alpha và điểm neo từng khung; xem
[contact sheet](studio-wardrobe-contact.jpg) và [hashes](studio-wardrobe-evidence.json).
Đây là xuất hình gốc bằng Blender CPU, không phải MiniMax hay gameplay.

Bản tích hợp Studio hỗ trợ tóc/trang phục bằng select có nhãn, không lưu chọn
lựa. Desktop và 375px mô phỏng kiểm tra cả bốn kết hợp. Hiện chỉ thử trên một
nhân vật; chưa có các góc/biểu cảm hoặc animation khác cho phối đồ mới.

Chạy lại cục bộ trong thư mục này: `blender -b --factory-startup --python render-wardrobe.py`,
sau đó `python pack-wardrobe.py` có Pillow và font DejaVu. Texture mới
ra trong `renders/textures`; không tự ghi đè asset đang được dùng trong app.
