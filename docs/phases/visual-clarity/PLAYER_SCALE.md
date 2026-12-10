# Tỷ lệ nhân vật chính so với môi trường

- Chibi chính mặc định ở map phân lớp giảm chiều cao vẽ từ 87 xuống 81 px thế giới (gần 7%). Dáng đứng, đi và ngồi dùng cùng tỷ lệ; bản perspective cũ giảm từ 93 xuống 87 trước khi áp dụng độ sâu.
- Hai bộ trang phục HD trong Life giảm khung vẽ từ 107 xuống 97 (gần 9%); dáng người thực trong khung vào khoảng 80–81 px thế giới, gần với NPC chuẩn 78 px. Bộ sprite cũ có vùng trống trên/dưới lớn hơn, người thực khoảng 74 px, nên giữ nguyên.
- Giữ vị trí đặt chân, vùng va chạm, điểm tương tác, vận tốc, camera, bóng tiếp đất và kích thước NPC/vật thể. Phòng thử bước chân `walkLab=side` giữ hiệu chuẩn 87 px để khớp tọa độ đế giày đo sẵn; cấu hình đó không phải lối chơi mặc định.

## Xác minh

Nền `6de40b8` (#312): build, TypeScript, lược đồ và gói offline đạt; 10/10 Node phạm vi art/vị trí. 10/10 Chromium desktop và 375 px/DPR3: hai bộ HD ở các hướng đi và sau tải lại, chibi mặc định đi trong văn phòng mới, và thử riêng hiệu chuẩn bước chân nam/nữ vẫn đạt ngưỡng cũ. Không đổi test ngưỡng trượt chân; không thử máy thật hoặc deploy production.
