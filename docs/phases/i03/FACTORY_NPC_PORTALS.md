# I03-B05 · Lâm qua cửa nhà máy và phố Đông Thành

Trong bản thử Life Bắc Kinh có bật đồng hồ, lúc 13:00 Lâm đi từ chỗ nghỉ phía trong đến cửa xưởng. Chỉ khi đến nơi, sprite, bóng, vùng chạm và vật cản của Lâm biến mất khỏi bản đồ cũ. Qua phố Đông Thành thấy một Lâm cạnh cửa, đứng đủ xa để người chơi vẫn bấm được đúng cửa; lúc 13:30 có thể quan sát Lâm đi tới ngưỡng rồi biến mất khỏi phố. Khi không quan sát, vị trí ban đầu được suy từ lịch; không thêm biến lưu NPC hoặc đồng hồ thứ hai.

Lối vào giữ nguyên; không di chuyển người chơi để nhường NPC. H15, ví Life, hồ sơ và bản lưu Travel không thay đổi. Không bật mặc định; London và Travel không tham gia. Chưa xác minh có thiết bị thật hoặc production.

Kiểm thử đúng phạm vi: 8 bài Node, 10 Chromium desktop/375px mô phỏng, TypeScript/build, ESLint và Prettier; bao gồm cả hai hướng qua cửa, tải lại ngoài phố, tương tác H15 và việc cửa vẫn bấm được khi Lâm đang ở bên cạnh. I03-B06 sẽ kiểm tra riêng tình huống người chơi đứng chắn cửa và NPC tiếp tục khi lối trống.
