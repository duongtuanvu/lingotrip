# I11-B02 · Dạo hồ Bắc Hải trong cảnh

Trong bản thử Life Bắc Kinh (`?life=walk&destination=china&life-clock=preview`), vào Bắc Hải lúc 10:00 đến trước 13:00 thứ Bảy hoặc Chủ nhật trong game, ngoài ca làm. Bấm/chạm Marta, chọn đi dạo rồi tự đi dọc bờ hồ. Chỉ xác nhận tại điểm ngắm hồ thật, khi cả Marta và người chơi đều đến đúng vị trí. Đóng bảng không đồng nghĩa với từ chối.

Cảnh di chuyển đúng Marta đã có; không thêm NPC thứ hai. Vị trí, va chạm, bóng và điểm bấm theo nhân vật. Khi kết thúc hoặc bỏ qua, Marta trở về vị trí thường. Nếu tải lại trong giờ, trạng thái đã nhận được khôi phục và Marta đi lại theo đường đã định. Không lưu nửa bước chân hoặc tự hoàn tất khi không có mặt. Phiên này lưu riêng theo nghề Life, kiểm tra lại giờ và sự hiện diện trước khi ghi; không sửa ví, ca làm, hồ sơ nhân vật, tiến độ Travel hay dữ liệu Worker/D1.

## Kiểm thử

Build (bao gồm typecheck, kiểm tra nội dung ngôn ngữ và gói offline), ESLint, Prettier và 10 Node tests theo phạm vi đạt. Playwright Chromium: 6 bài I11 đạt trên desktop và mobile mô phỏng 375 px. 10 bài I09 về thời tiết, cửa và NPC Đông Thành cũng được chạy để kiểm tra hồi quy chung cảnh. Không kiểm thử máy thật và không phát hành production.

Ảnh Playwright từ phiên chơi thật:

- Desktop: [Gặp Marta cạnh hồ](beihai-lookout-desktop.webp), [hội thoại khi xác nhận](beihai-dialogue-desktop.webp).
- Mobile mô phỏng: [Gặp Marta cạnh hồ](beihai-lookout-mobile.webp), [hội thoại khi xác nhận](beihai-dialogue-mobile.webp).
