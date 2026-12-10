# I03-B03 · Giữ đúng lịch Lâm khi người chơi qua cửa

Bài kiểm thử ra/vào cửa thật giữa phòng kiểm tra và Đông Thành. Trong lúc người chơi ở ngoài phố, đồng hồ v1 có thể qua giờ nghỉ trưa; ngoài phố không xuất hiện thêm Lâm hoặc bảng lịch nhà máy. Khi trở lại, game đọc đúng giờ và dựng đúng một Lâm tại vị trí nghỉ. Người chơi có thể chạm dấu hội thoại của NPC như trong phòng; các bản ghi nghề, ví, hồ sơ và Travel giữ nguyên. Không mô phỏng NPC đi ngoài phố hoặc tự đổi bản đồ trong batch này.

Tiếp theo I03-B04 sẽ thử đường đi thật qua một cửa trong phạm vi hai vùng, có quy tắc chuyển quyền hiển thị đúng một NPC, kiểm tra va chạm và giữ nhân vật nhiệm vụ đúng giờ. Không coi việc người chơi tự đi qua cửa hoặc NPC xuất hiện khi tải lại là NPC đã đi giữa hai vùng.

Kiểm trên runtime `29bdab6`: 2 Chromium desktop và 375 px giả lập, bấm hai cửa và dấu hội thoại thật, không nạp kết quả nhiệm vụ hay di chuyển bằng API. ESLint/Prettier có kiểm trong phạm vi. Không thay đổi runtime hay sản xuất.
