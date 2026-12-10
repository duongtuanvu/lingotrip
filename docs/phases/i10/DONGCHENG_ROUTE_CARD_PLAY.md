# I10-B02B · Nhặt và trả thẻ chỉ đường ở Đông Thành

Trong bản thử Life Bắc Kinh, khi trời mưa và Lý Văn đã tới nhà chờ, một tấm thẻ xuất hiện trên lối đi. Người chơi tự chạm/bấm thẻ, đọc lời nhắn tiếng Trung và chọn người nhận. Có pinyin và bản dịch mở theo yêu cầu; đáp sai có hướng dẫn và được chọn lại. Chọn đúng mới nhặt thẻ. Sau đó người chơi tới gặp Lý Văn và chủ động xác nhận trả. Không có hộp thoại tự mở khi đi ngang; có thể đóng thẻ, từ chối hoặc bỏ qua.

Vật thể không chắn đường. Cảnh cùng phiên mới áp dụng đúng một hiệu ứng tạo/thu/dọn; khóa phiên đọc lại giờ, vị trí người chơi và Lý Văn vào lúc tương tác. Tải lại khi đang cầm thẻ khôi phục bước bàn giao nhưng chưa mở nút Trả nếu chưa bấm Lý Văn. Mưa tạnh hoặc rời khu dọn hình ảnh và panel; nếu quay lại trong cùng đợt mưa thì chỉ khôi phục phiên hợp lệ. Không đụng dữ liệu Travel, hồ sơ, ví, tiến độ nghề hoặc gửi thông báo ra ngoài.

Phạm vi: một tình huống thời tiết trong bản thử Đông Thành. Đây chưa phải toàn bộ Phase I10; các tình huống công việc và giao thông còn bổ sung. Không triển khai production hay xác nhận thiết bị thật.

Ảnh gameplay thật: [thẻ vật lý trong cảnh desktop](dongcheng-physical-card-desktop.webp) · [panel đọc ở viewport 375px mô phỏng](dongcheng-card-reading-mobile.webp).

Kiểm thử cục bộ: build/typecheck, ESLint/Prettier, gói offline, 9 Node và 16 Chromium đạt. Chromium gồm 6 lượt trả thẻ/từ chối/mưa tạnh và 10 hồi quy thời tiết/giờ mở cửa/âm nền trên desktop và 375px. Lượt đầu phát hiện đối tượng nhìn thấy nhưng bị định tuyến vào nhánh vật thể Travel; đã nối đúng nhánh Life và chạy lại toàn bộ phạm vi.
