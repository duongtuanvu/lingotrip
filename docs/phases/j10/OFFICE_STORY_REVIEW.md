# J10-B03 · Hai cách ôn báo lịch họp sau ca

Trong bản thử Kế hoạch cuộc sống cho nhân viên văn phòng, khi Lý Mai đã xác nhận phương án H20, người chơi có thể trở lại gặp cô ấy và chọn **Ôn cách báo lịch**. Có hai cách: đi tới bàn làm việc để tự ôn hoặc báo lịch trực tiếp với Lý Mai. Mục tiêu đang chọn chỉ ưu tiên cách hiển thị; cả hai lựa chọn đều mở. Không bắt buộc hoàn thành để tiếp tục chơi.

Giờ và phòng lấy từ đúng phương án H20 đã báo: chuyển sang phòng 204 lúc 16:00 hoặc lùi tới 16:30 tại phòng 302. Câu trả lời dùng lại nội dung H20. Chọn sai cho phép thử lại, không ghi tiến độ. Chọn đúng tại điểm tương tác đã chọn thì câu tiếng Trung, pinyin và nghĩa tiếng Việt xuất hiện ở lần gặp sau và trong **Câu báo lịch đã ôn**. Bàn làm việc dùng lối tiếp cận ngoài phần va chạm; không đi xuyên bàn hay dịch chuyển người chơi.

Không sửa nhiệm vụ H14/H20, không trao thưởng, không trừ tiền hay tự chỉnh đồng hồ. Chỉ ghi một kết quả nhỏ, kiểm tra lại nhánh H20, cảnh và vị trí thật trước khi lưu. Không bật mặc định, không deploy.

## Kiểm thử

**52 Node**, build có TypeScript/gói offline, ESLint và Prettier đạt. **4 Chromium** ở desktop và 375 px, **2 WPE WebKit Linux** ở 375 px. H14/H20 được dựng trước qua bộ chuyển trạng thái hiện có để tách kiểm thử tính năng mới. Không dựng trước phần ôn: cả hai tuyến bấm Lý Mai/bàn thật, đi qua cảnh, kiểm tra sai rồi đúng, xem câu đã ôn qua tải lại. Kiểm tra riêng lối đến bàn không chạm biên va chạm. H14/H20, số dư, đồng hồ và Travel/London giữ nguyên.

[Ảnh Chromium 375 px](office-review-mobile.webp). Chưa xác minh điện thoại thật; không deploy, không công bố CI PASS.
