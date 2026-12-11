# J11-B10 · Giữ tiến độ sự kiện sinh nhật đang dở

- **Tuyến kiểm tra:** Hồ sơ logistics mới, qua cửa thật tới chợ, gói và bàn giao ca đầu, nhận 6 CNY rồi chuyển sang ca ngày 2 bằng đồng hồ trên UI. Không dựng dữ liệu ca, tiền công, quan hệ hoặc đồng hồ.
- **Khôi phục:** Trong chế độ thử sự kiện, nhận lời làm thiệp cho Tôn Mỹ và tải lại. Bàn thiệp xuất hiện và trạng thái nhận lời còn nguyên. Tại bàn, chọn câu “生日快乐！”; tải lại lần thứ hai trước khi trao thiệp, xác nhận tấm thiệp còn có thể trao.
- **Không lặp:** Trao thiệp một lần rồi tải lại, Tôn Mỹ nhớ lời chúc, không còn nút trao thiệp. Hồ sơ, ví (6 CNY), đồng hồ, ca logistics và dữ liệu Travel Bắc Kinh/London giữ nguyên theo byte trong cả sự kiện.
- **Bằng chứng:** Chromium desktop (47,4 giây) và mobile 375 px giả lập (58,8 giây), 2/2 trên bundle `index-8JGzU4Su.js`. Test chỉ xác minh tính năng có cờ xem thử; không đổi mặc định, không triển khai production, không chứng nhận máy thật.
