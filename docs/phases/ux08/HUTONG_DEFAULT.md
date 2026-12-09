# UX08-B17 · Mở mặc định ngõ Hutong 2.5D

Ngõ Hutong dùng cảnh 2.5D khi vào từ bản đồ khác hoặc từ hồ sơ đã lưu.
`?hutong=legacy` vẫn mở renderer cũ. Cảnh giữ nguyên định danh nội dung học,
nhân vật Trần Tú, chuông cửa và các lối nối sang nhà hàng, chợ và những khu vực cũ.

Điểm lưu hợp lệ ở cảnh mới được giữ nguyên. Nếu tọa độ ở cảnh cũ nằm trong
tường khi tải cảnh mới, nhân vật được đưa về điểm có thể đi lại. Tiến độ học
không thay đổi. Không thay đổi cấu hình Worker, D1 hoặc dữ liệu production.

Kiểm tra hồi quy bao gồm tương tác trực tiếp bằng chuột/chạm, lối đi và cửa
nhà hàng hai chiều, tải lại ngoại tuyến, hành trình Bắc Kinh và renderer cũ.

Build/typecheck, lint và 190 unit test đã đạt tại nhánh triển khai. Chromium + Worker local chạy 12/12 trên desktop và mobile mô phỏng 375 px; không phải iPhone thật.

Khi tích hợp với `7fb35fc`: build/typecheck, lint, 195 unit test và 6/6 ca Hutong desktop/375 px đều đạt.
