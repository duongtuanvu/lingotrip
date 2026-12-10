# E3 · Ga tàu điện London (preview Cartoon)

- Dùng `?visual-style=cartoon` hoặc `?londonTubeArt=cartoon`. Thêm `londonTubeArt=original` để giữ đồ họa 2.5D hiện tại; `?londonTube=legacy` luôn ưu tiên renderer phối cảnh cũ.
- Toa tàu thân kem, cửa đôi đỏ và đai xanh than. Thành ga gạch men với viền đỏ, đường ray có lòng tối, mép vàng và chữ “MIND THE GAP” căn theo phối cảnh. Máy vé có màn hình/khe nhận vé, ghế và cửa sang quán cà phê có nhận dạng riêng; biển chỉ lối có tương phản vàng trên nền tối.
- Vẫn dùng Phaser, không tải thêm ảnh qua mạng. Giữ layout, footprint, lời thoại Ellie, bài học tiếng Anh London, dữ liệu lưu và đường đi quán cà phê. Không mô phỏng tàu chạy, không bật mặc định hoặc deploy.

## Kiểm tra

- Build, TypeScript, 2 Node, ESLint/Prettier và 12 ca Playwright Chromium desktop/375 px giả lập đạt. Xác minh đường ray không đứng được, vé và biển chỉ lối có tương tác thật, đối thoại Ellie, cửa cà phê, tải lại offline và hai fallback.
- Build tĩnh không chạy Worker. Chưa thử trên thiết bị thật, chưa đo FPS.
