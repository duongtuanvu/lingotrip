# I03-B01 · Bộ đường đi dùng chung cho NPC

Tách việc tìm quãng đường và lấy vị trí theo thời lượng ra khỏi vòng lặp NPC chợ của RPG06, giữ nguyên API, định dạng khôi phục và nhịp hoạt động cũ. Bộ đi một chiều cho Life mới chỉ là lõi: giữ ID của NPC đang đi, bỏ đúng vật cản của NPC đang đi, có kiểm tra cả đoạn đường và khoảng cách với người chơi. Khi bị chặn hoặc đang tạm dừng, vị trí và thời lượng không tiến, không nhảy cóc hoặc đi bù. Mỗi lượt cập nhật tối đa 100 ms.

Chưa di chuyển NPC trên bản này; B02 ghép Lâm vào cảnh nhà máy, giữ NPC cũ. Qua cửa, liên bản đồ và hoạt họa theo hướng thuộc các batch sau.

Ứng viên từ `f1a2019`: 10 test Node (lõi mới và hồi quy routine cũ), 4 Chromium desktop + 375 px giả lập trên chợ Travel: NPC tự đi, phản ứng và khôi phục đúng vị trí. Dùng nội dung cục bộ dự phòng; Worker tích hợp và máy thật không nằm trong batch này. Build/type/lint/format.
