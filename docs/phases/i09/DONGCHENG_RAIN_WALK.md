# I09-B03 · Lý Văn đi đến nhà chờ khi mưa

Trong bản thử Life Bắc Kinh, Lý Văn cầm ô, đi theo lối phố Đông Thành đến cạnh nhà chờ xe buýt khi mưa và quay về khi hết mưa. Đây là cùng NPC đã có, không thêm bản sao. Mái che và lối đi hiện có giữ nguyên; Lý Văn đứng cạnh nhà chờ, không đứng chắn cửa hoặc đi xuyên đồ vật. Khi người chơi ở ngay trên đường, NPC chờ và đi tiếp khi lối thông.

Hình, bóng, biển tên và vùng bấm đi cùng một vị trí. Khi đến nhà chờ, người chơi đứng ở chỗ tiếp cận cạnh Lý Văn để tương tác; khi Lý Văn trở về, game khôi phục lối tiếp cận cũ. Trạng thái vật lý của Lý Văn và Lâm được ghép trên cùng bản đồ, không ghi đè lẫn nhau. Không đổi ví, tiến độ, Travel hay thời gian game.

Đây là nghiệm thu kỹ thuật một khu của bản thử, không phải thời tiết đã mở rộng cho toàn bộ map hoặc đã được duyệt phát hành. Không khẳng định FPS hay loa trên thiết bị thật.

Ảnh từ gameplay thật: [Chromium desktop](ly-van-umbrella-desktop.webp) · [Chromium 375px mô phỏng](ly-van-umbrella-mobile.webp). Bài kiểm thử quan sát điểm trung gian, chạm/bấm đúng NPC khi đã đến và xác nhận nhân vật trở về khi đồng hồ sang 18:00.

Kiểm thử cuối: build/typecheck, ESLint/Prettier, 15 Node và 14 Chromium đạt. Chromium gồm năm luồng thời tiết và hai hồi quy Lâm qua cửa xưởng, chạy desktop lẫn 375px mô phỏng. Lượt đầu phát hiện điểm bấm chạy về chỗ đứng cũ và bấm lệch khi bố cục thay đổi. Đã sửa lối tiếp cận của NPC và dùng tọa độ click/chạm hiện hành; giữ kiểm tra đến đúng NPC/cửa và chạy lại đủ phạm vi.
