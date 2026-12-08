# P2 · Phố cổ, công viên và bảo tàng; hai bản thu thử nghiệm

## Học liệu

Thêm 24 từ và 6 vật thể học trong Hutong, Bắc Hải, Cố Cung. Câu ví dụ tự viết theo trải nghiệm giả lập, không diễn giải thành quy định du lịch của địa điểm thực. Pinyin được đối chiếu với bản [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) đã ghim, cùng giấy phép CC BY-SA 4.0 cho phần dữ liệu trích.

Kiểm kê bằng `node scripts/learning-inventory.ts`: 149 từ tại 41 điểm gồm 29 vật thể và 12 NPC; 20 chủ đề; 81 từ khớp dòng Pinyin đã ghim; 2 từ có tham chiếu bản thu thật. Chưa đạt tiêu chí P2. Không đếm giọng máy làm bản thu hoặc đếm NPC làm vật thể.

## Bản thu

Hai bản ghi tiếng Phổ thông Bắc Kinh: [苹果](https://commons.wikimedia.org/wiki/File:Zh-p%C3%ADnggu%C7%92.ogg) và [请问](https://commons.wikimedia.org/wiki/File:Zh-q%C7%90ngw%C3%A8n.ogg) của Wei Gao, Vion Nicolas / The Shtooka Project, [CC BY 2.0 Pháp](https://creativecommons.org/licenses/by/2.0/fr/). Từ Ogg chuyển thành MP3 mono, không đổi lời và không đổi tốc độ. Ghi tác giả, giấy phép và liên kết gốc trong Cài đặt → Tác giả bản thu. Hai file được host cùng app, không yêu cầu truy cập Wikimedia để phát. Build kiểm tra SHA-256 của file so với mục học, unit test kiểm tra cả từ, giấy phép và liên kết.

## Kiểm thử local

- Lint, format, validate, typecheck và build: PASS.
- Unit/integration: 37/37 PASS. Kiểm chuyên biệt đường đi tới vật thể và Pinyin của 72 từ thêm trong ba nhóm nội dung.
- Playwright Chromium qua Worker local: 26/26 PASS trên desktop/mobile giả lập, gồm đối thoại cũ, danh mục xuyên khu, các bảng mới và giải mã bản thu.
- Bản thu: FFprobe đọc được MP3, Playwright gọi phát âm thanh và thấy thời lượng sau khi giải mã bằng Chromium.
- Điện thoại thật và đánh giá âm thanh bằng tai: UNVERIFIED. Không merge/deploy.
