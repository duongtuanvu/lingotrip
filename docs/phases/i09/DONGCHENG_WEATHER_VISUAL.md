# I09-B02A · Nhãn và hiệu ứng thời tiết ở phố Đông Thành

Trong bản thử Life Bắc Kinh, người chơi thấy nhãn chữ “Trời quang”, “Trời nhiều mây” hoặc “Trời đang mưa”. Khi mưa, cảnh dùng một lớp tô sáng/tối hiện có và tối đa 24 vệt mưa trên một đối tượng Graphics. Lớp này không nhận tương tác. Khi giảm chuyển động, giữ nhãn và lớp màu tĩnh, không vẽ vệt chuyển động. Vào văn phòng không còn mưa hay nhãn ngoài trời; quay ra vẫn thấy cùng thời tiết của giờ hiện tại.

[Ảnh Chromium desktop: trời quang (trái), trời mưa (phải)](dongcheng-clear-rain-desktop.webp). Ảnh lấy từ canvas gameplay trong cùng lượt kiểm thử, không phải concept. So sánh màu nhẹ để vẫn đọc rõ nhân vật, cửa và biển chỉ dẫn.

Phạm vi: Đông Thành, bản thử; không đổi bản lưu, không thêm audio, không nghiệm thu máy thật hay FPS. B02B làm âm nền chỉ phát khi người chơi chọn bật. B03 làm NPC tự đi trú mưa.

[Ảnh Chromium mobile mô phỏng 375px: trời quang (trái), trời mưa (phải)](dongcheng-clear-rain-mobile.webp).

Kiểm thử cục bộ: build, typecheck, ESLint/Prettier và 6 Node đạt. 6/6 lượt Chromium cho thời tiết và 4/4 hồi quy văn phòng, chia đều desktop/375px. Có thao tác chạm cửa thật trên canvas, tải lại, đồng hồ lỗi và giảm chuyển động. Lượt so tọa độ chờ khung hình/camera ổn định sau đổi cảnh để bấm đúng cửa; không bỏ kiểm tra vị trí cửa.
