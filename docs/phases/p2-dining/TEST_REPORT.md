# P2 · Quán ăn và chợ

Thêm 24 mục từ có ví dụ Trung–Việt, ở 6 điểm tương tác thật: bảng món cơm, bảng khẩu vị, bàn đũa/khăn giấy, sạp trái cây, sạp rau củ và cân ở quầy tính tiền. Giữ mã từ và dữ liệu cũ. Câu ví dụ nói đủ món, lượng, đơn vị và hành động; số liệu giá là ví dụ trong bài chứ không phải giá thật.

Phiên âm được đối chiếu cùng bản [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) đã ghim ở batch metro. Phiên âm trích có giấy phép CC BY-SA 4.0; nghĩa Việt và ví dụ viết mới.

Kiểm kê bằng `node scripts/learning-inventory.ts`: 125 từ gắn với điểm học / 23 vật thể / 12 NPC / 20 chủ đề. Trong đó 57 từ có bằng chứng Pinyin ghim vào từ điển. Giọng trên thiết bị không được tính là bản thu; bộ này chưa có bản thu đi kèm.

- Đối chiếu 57 dòng phiên âm: PASS; 24 dòng mới.
- Typecheck, build, lint: PASS.
- Unit/integration: 36/36 PASS.
- Playwright Chromium qua Worker local: 18/18 PASS, gồm cả đổi thẻ ở quán ăn/chợ trên desktop và mobile giả lập.
- Điện thoại thật: UNVERIFIED. Không merge hoặc deploy.
