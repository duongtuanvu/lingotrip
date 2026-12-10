# I09-B02B · Âm nền thời tiết tùy chọn

Chỉ hiện trong bản thử Life ở phố Đông Thành. Mặc định tắt, không tải MP3 khi chưa bật. Nút Âm nền dùng trình phát hiện có: trời quang/nhiều mây dùng tiếng phố, mưa dùng âm mưa nhẹ tự tổng hợp. Chuyển thời tiết không mở trình phát thứ hai. Chuyển vào nhà hoặc rời khu thì dừng và tắt; quay ra người chơi tự bật lại.

Âm mưa do script có sẵn tổng hợp từ nhiễu lọc; không dùng bản ghi âm, giọng nói, dịch vụ ngoài hoặc âm giật mình. Tái tạo bằng `python scripts/synthesize-city-ambience.py --track rain` (cần NumPy và FFmpeg). Tệp gốc 12 giây, mono 22.05 kHz, 60.569 byte. Dùng chung chính sách tải âm nền theo yêu cầu; ảnh và quy tắc thời tiết không cần MP3. Không cam kết nghe âm nền khi offline.

Kiểm tra HTMLMediaElement thật bằng Chromium: nguồn phát đang chạy, không request khi chưa bật, chuyển nguồn một lần theo thời tiết, không phát khi vào văn phòng, có thể bật lại khi ra và tắt ngay. Đây là kiểm tra trình phát trên trình duyệt, không phải bằng chứng âm lượng loa điện thoại thật.

Đã sửa chạm lệch sau khi DOM thay đổi chiều cao lúc chuyển cảnh trong bản thử: lấy vị trí chạm gốc và kích thước canvas hiện hành thay vì lệ thuộc vào tọa độ bounds cũ. Luồng cửa desktop/375px được giữ nguyên; lượt lặp riêng trên 375px xác nhận ba lượt ra/vào độc lập. Gói offline, build/typecheck, ESLint/Prettier và hồi quy Chromium cục bộ đạt.
