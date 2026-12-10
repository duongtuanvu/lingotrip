# J01-B03A · Báo giá tỏi ở rổ thật

Rổ `market/aromatics` có tỏi nhận diện được, liên kết từ vựng `daily-garlic`: 大蒜, _dàsuàn_, lượng từ 头, “củ”. Ví dụ: 我想买两头大蒜。 (_Wǒ xiǎng mǎi liǎng tóu dàsuàn._) “Tôi muốn mua hai củ tỏi.” Giá trong game là 120 fen mỗi củ, 45 g chỉ là số cân minh họa, không dùng để tính tiền.

Giỏ có tỏi dùng mã v3 riêng; các giỏ không có tỏi vẫn dùng v1/v2. Giá, đơn vị, thứ tự dòng và số gam đã xác định trước, kiểm tra lại từ mã. Hai củ tỏi và 500 g gạo báo giá 640 fen, cân mô phỏng 590 g. Báo giá chưa phải biên nhận; không thu tiền, cấp tồn hoặc đổi giao diện ở batch này.

21 Node cho danh mục, báo giá và hồi quy v1/v2; scope lint/typecheck/format. Playwright đi trực tiếp từ rổ tỏi tới cân, bàn đóng gói và Tôn Mỹ trước khi có UI tỏi: 2/2 Chromium desktop và 375 px mô phỏng. Đây là xác minh đường đi, không phải đã mua tỏi. [Phác thảo riêng cho khay trứng và quầy thịt](EGG_AND_MEAT_FIXTURE_SKETCH.md) chưa phải vật thể trong game. Không deploy.
