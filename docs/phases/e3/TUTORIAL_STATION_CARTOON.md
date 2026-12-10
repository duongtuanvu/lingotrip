# E3 · Nhà ga hướng dẫn (preview Cartoon)

- Mở nhà ga hướng dẫn bằng `?visual-style=cartoon` hoặc `?tutorialStationArt=cartoon`. Thêm `tutorialStationArt=original` để giữ đồ họa 2.5D cũ; `?tutorialStation=legacy` luôn ưu tiên renderer phối cảnh cũ.
- Kiểu ga hiện đại có nền sáng, dấu mép đường ray, quầy vé kính và khe phục vụ, bảng tuyến, mặt đồng hồ và hai mô hình toa. Ghế xếp theo hàng; màu của cổng quay về sân và cổng đi Bắc Kinh khác nhau. Không tải thêm ảnh từ mạng.
- Không đổi sơ đồ, vị trí vật thể, ID, va chạm, lời thoại, bài học hay dữ liệu lưu. Không đổi sân hướng dẫn, nhà ga Đông Trực Môn hoặc London. Không bật mặc định và không deploy.

## Kiểm tra

- Build, TypeScript, 2 Node, ESLint/Prettier và 10 ca Playwright Chromium desktop/375 px giả lập đạt. Đối chiếu tương tác quầy vé/đồng hồ/người hướng dẫn, đi qua link sân và sân bay, phục hồi vị trí offline và nguyên trạng cả hai fallback.
- Build tĩnh dùng nội dung học dự phòng, không chạy Worker. Chưa thử trên thiết bị thật, chưa đo FPS.
