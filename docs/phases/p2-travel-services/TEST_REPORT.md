# P2 · Dịch vụ sân bay, cửa hàng và khách sạn

- Thêm 40 từ và 10 vật thể học, gồm cửa lên máy bay, trạng thái chuyến bay, quầy làm thủ tục/hỗ trợ, cửa hàng và hỗ trợ phòng khách sạn. Ví dụ tự viết, có chủ thể và số lượng/đơn vị rõ; số chuyến, thời gian và giá trong ví dụ không phải thông tin dịch vụ thật.
- Khu sân bay có hơn 48 revision được chia trang có con trỏ, giữ thẻ cùng tham chiếu. Tải theo từng điểm và danh mục Sổ từ vẫn giữ nguyên. Bộ test giả lập kiểm danh mục 500 từ; không tính dữ liệu test vào học liệu.
- Thêm 4 bản thu [牛奶](https://commons.wikimedia.org/wiki/File:Zh-ni%C3%BAn%C7%8Ei.ogg), [面包](https://commons.wikimedia.org/wiki/File:Zh-mi%C3%A0nb%C4%81o.ogg), [茶](https://commons.wikimedia.org/wiki/File:Zh-ch%C3%A1.ogg), [水果](https://commons.wikimedia.org/wiki/File:Zh-shu%C7%90gu%C7%92.ogg), cùng bộ có giấy phép CC BY 2.0 Pháp của Wei Gao và Vion Nicolas / Shtooka. Lưu cùng ứng dụng; chuyển Ogg sang MP3 mono, không đổi tốc độ; ghi công ở Cài đặt.
- Thêm đối chiếu phát âm cho 65 từ cũ. Trong 189 mục từ công bố, 186 mục khớp dòng chính xác của bản [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) đã ghim. Ba cụm 直走, 多少钱, 开放时间 chưa có mục nguyên cụm trong bản nguồn này, không tính là đã đối chiếu. Tỷ lệ này không phải xác nhận bản dịch hay đánh giá nghe.

Kiểm kê: 189 từ / 39 vật thể / 12 NPC / 20 chủ đề / 6 bản thu. Chưa hoàn thành P2.

## Kiểm thử local

- 186 dòng đối chiếu nguồn, lint, format, validate, typecheck và build: PASS.
- 42 unit/integration trên snapshot cùng tính năng giọng máy đã merge: PASS.
- Tính năng học liệu/âm thanh mới: 34 Playwright Chromium desktop/mobile qua Worker local PASS (bao gồm mở bài, kiểm phân trang và giải mã file thu). Phát âm trên điện thoại thật: UNVERIFIED.
- Không merge/deploy.
