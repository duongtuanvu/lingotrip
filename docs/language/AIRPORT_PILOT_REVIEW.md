# Bài thử: Tìm băng chuyền hành lý

Bài nháp dành cho người Việt học Quan thoại phổ thông. Mục tiêu: hỏi nơi lấy hành lý một cách lịch sự và hiểu chỉ dẫn xem màn hình để xác định băng chuyền theo chuyến bay. Không gán HSK/GF khi chưa có người đối chiếu cấp; không phát audio.

## Thành phần

- Ba mục có sẵn được chuẩn hóa thành revision mới: 行李 (hành lý), 行李箱 (va li), 转盘 (băng chuyền tròn, nghĩa trong cảnh nhận hành lý). Ba ví dụ tương ứng.
- Một hội thoại ba lượt, một bài kiểm tra có hai cách trả lời chấp nhận được trên bản nháp, và một lesson liên kết bảng hành lý với NPC Lý Mai. Tất cả vẫn DRAFT; không có endpoint/game path xuất bản.
- [Trang đến của Sân bay Quốc tế Thủ đô Bắc Kinh](https://www.bcia.com.cn/lkzndd.html): đối chiếu bối cảnh khu nhận hành lý, không lấy nguyên lời thoại. [CC-CEDICT/MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) bản 2026-12-07 dùng cho phiên âm nguyên từ. Văn bản ví dụ và bản dịch là nội dung soạn riêng, chưa xác nhận quyền và ngôn ngữ.

## Hàng chờ kiểm duyệt

1. Reviewer tiếng Trung kiểm tra nghĩa theo cảnh, giọng nói tự nhiên, mẫu câu, chuyển lượt, bản dịch/đáp án và cấp độ theo chuẩn GF. Chú ý 转盘 đứng một mình có nhiều nghĩa.
2. Reviewer quyền nội dung xác minh phạm vi quyền và nguồn từng trường; trang sân bay không mặc nhiên cấp quyền sao chép nội dung. Mẫu hiện không có audio.
3. Sau khi cập nhật, xuất hàng chờ mới bằng `node scripts/airport-review-packet.ts`. Dùng đúng digest + phiên bản validator để duyệt; quy trình không cung cấp khóa hay danh tính giả. Không đổi DRAFT từ trình duyệt hoặc nhập seed trực tiếp vào manifest.
4. Chỉ đưa vào release sau khi xử lý tất cả blocker, có review hợp lệ, test lại game với API và được chủ dự án cho phép. Không cần lịch hoặc tài nguyên trả phí.

Chưa liên hệ người ngoài hay có phê duyệt thật. Bước còn lại cần người duyệt tiếng Trung và xác nhận quyền; không tăng kho từ trước mốc này.
