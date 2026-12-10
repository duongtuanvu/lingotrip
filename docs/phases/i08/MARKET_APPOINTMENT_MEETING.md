# I08-B03 · Gặp Tôn Mỹ cạnh sạp trái cây

Chỉ áp dụng trong bản thử Life Bắc Kinh có đồng hồ và nghề logistics. Khi đến giờ đã chọn (12:15 hoặc 12:45), Tôn Mỹ rời quầy và đi bộ theo lối có sẵn tới cạnh sạp trái cây. Game giữ một NPC `sun`: hình, bóng, điểm bấm và vùng va chạm di chuyển cùng nhau; không tạo bản sao và không sửa dữ liệu bản đồ gốc. NPC chờ khi người chơi chắn lối, không ép người chơi đổi chỗ. Hoạt cảnh gấp hàng dừng khi NPC rời quầy.

Chỉ mở lượt trò chuyện khi chính NPC đã đến điểm hẹn và người chơi đứng trong vùng tương tác. Game đọc lại giờ và vị trí trực tiếp từ cảnh khi giữ khóa lưu. Đoạn trò chuyện có chữ Trung, pinyin và tiếng Việt. Gặp xong vẫn có thể đọc lại khi tương tác; không ghi nhận lần hai. Sau 15 phút trong game, NPC về quầy. Không thưởng tiền, sửa tiến độ nghề, can thiệp bản lưu Travel hoặc gửi thông báo bên ngoài trò chơi.

## Kiểm thử

- `tests/life-market-appointment.test.ts` và `tests/life-market-meeting-*.test.ts`: quy tắc giờ, đường đi thật, chờ rồi đi tiếp, không sửa bản đồ gốc và giữ nguyên một NPC.
- `tests/e2e/i08-market-meeting.spec.ts`: quan sát các vị trí trung gian trên cảnh thực, bấm/chạm NPC, gặp, đọc hội thoại, tải lại và quay về quầy. `tests/e2e/i08-market-appointment.spec.ts` giữ luồng đặt, đổi giờ và hủy.
- Kết quả cục bộ: build (gồm typecheck, schema ngôn ngữ và gói offline), ESLint/Prettier theo file và 8 Node đều đạt. Hai luồng Chromium, mỗi luồng chạy desktop và mobile mô phỏng 375px: 4/4 đạt.
- Không phải kết quả thiết bị thật hay duyệt phát hành production.
