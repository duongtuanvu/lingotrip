# P2 · Hoàn thành mốc học liệu 500 từ

## Nội dung trong bản 0.2.10

- **500 mục từ** độc lập, có chữ Hán, Pinyin, nghĩa Việt, từ loại, ví dụ Trung–Việt và liên kết vào các điểm học. Không dùng dữ liệu giả lập để tính chỉ tiêu.
- **150 vật thể tương tác thực sự trong 12 cảnh** (gồm cả hai cảnh hướng dẫn), **12 điểm NPC** được đếm riêng, **20 chủ đề**. Các nhóm được chủ động bố trí theo ngữ cảnh và dùng đồ họa có sẵn cùng phối cảnh, giữ tọa độ lưu và ID cũ.
- Đối chiếu từng mục từ: **497 mục khớp nguyên mục từ CC-CEDICT; 3 cụm khớp qua từng thành phần** (直+走, 多少+钱, 开放+时间). Nguồn [CC-CEDICT/MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), bản 2026-12-07T06:04:36Z, CC BY-SA 4.0; ví dụ và nghĩa Việt tự biên soạn. Không tự gán HSK. Đây không phải chứng nhận toàn bộ bản dịch bởi giáo viên bản ngữ.
- **26 bản thu Phổ thông có giấy phép** của Wei Gao và Vion Nicolas / The Shtooka Project (CC BY 2.0 Pháp), chuyển sang MP3 và phục vụ cùng ứng dụng. Có liên kết từng tệp gốc, giấy phép và ghi công trong Cài đặt. Build kiểm checksum; bộ test đối chiếu đủ 26 lời đọc/nguồn/tệp. Thẻ còn lại dùng giọng trên thiết bị nếu trình duyệt có giọng phù hợp; không tính giọng máy ở số bản thu và không bịa dữ liệu audio.

Kiểm kê lại bằng `node scripts/learning-inventory.ts`. Các batch: ăn uống/mua sắm/lưu trú (60 từ); sân bay/metro/phố/Hutong (60); hướng dẫn/công viên/bảo tàng (60); gia đình/thông báo/tiện ích/vật liệu (63); nhóm dịch vụ và ngữ cảnh thường gặp (68). Cộng 311 từ và 111 vật thể so với mốc 189/39, đạt mục tiêu 500/150.

## Kiểm thử

- Lint, format, dữ liệu bản đồ, typecheck và production build: PASS.
- 43 unit/integration: PASS. Bao gồm kiểm kê, đối chiếu phiên âm và bản thu, endpoint phân trang, không mất mục trong Sổ từ, và đường đi tới tất cả điểm tương tác.
- 36 Playwright Chromium hồi quy và 64 Playwright Chromium qua Worker local: PASS (desktop/mobile giả lập). Kiểm đếm xuyên đủ 12 khu, mở bài và bản thu trong game, phân trang, dữ liệu cũ và tùy chọn nghe/ôn tập.
- Điện thoại thật và đánh giá chất lượng âm thanh bằng tai: UNVERIFIED. Không tự merge hoặc triển khai.
