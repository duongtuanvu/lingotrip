# UX09-B09 · Kiểm tra tương thích vị trí lưu ở 14 bản đồ

Batch này chỉ bổ sung kiểm thử, không thay đổi cách lưu, nội dung học, bản
đồ hoặc cấu hình production. Bộ test kiểm tra danh sách 14 bản đồ khớp
dữ liệu game để một bản đồ mới không bị bỏ sót.

## Phạm vi

| Nhóm | Bản đồ |
| --- | --- |
| Hướng dẫn | Sân hướng dẫn, ga hướng dẫn |
| Bắc Kinh | Sân bay, ga Đông Trực Môn, phố Đông Thành, Hutong, khách sạn, nhà hàng, cửa hàng tiện lợi, Bắc Hải, Cố Cung |
| Có vị trí trình bày riêng | Chợ Bắc Kinh |
| London | Ga tàu điện, quán cà phê |

Với 13 bản đồ dùng chung vị trí trong hồ sơ, test lấy mẫu trên lưới nửa
ô từ hình học thật: một vị trí hợp lệ ở cả hai bố cục, một vị trí chỉ hợp
lệ ở bản cũ và một vị trí chỉ hợp lệ ở bản 2.5D. Chế độ mặc định, URL thử
cũ và URL `legacy` đều kiểm tra biên; tọa độ ngoài bản đồ, NaN và vô cực
bị từ chối. Một tọa độ nằm trong biên nhưng quá sát mép cũng được kiểm tra
riêng: khôi phục về điểm đi được ở 2.5D, hoặc về điểm xuất phát ở bản cũ.

Khi tọa độ cũ bị công trình chắn, test xác nhận điểm được khôi phục có
đường đi từ điểm xuất phát và không đổi qua lần đọc tiếp theo. Với Chợ,
vị trí nằm trong sàn mở rộng nhưng ngoài biên hồ sơ cũ chỉ được chấp nhận
ở trạng thái bố cục, không dùng làm tọa độ hồ sơ chung.

Các ca giữ nguyên tên, nhân vật, ví (nếu có), thiết lập và lịch sử hợp lệ
khi đổi tọa độ. Một ca chạy hàm `restore` với bộ đọc lưu trữ giả lập trong
bộ nhớ để kiểm tra đúng khóa Beijing/London, lọc lịch sử khác hành trình,
từ chối hồ sơ đặt nhầm khóa theo cả hai chiều và không ghi đè hồ sơ.

## Giới hạn

Đây là kiểm thử Node ở tầng mã đọc hồ sơ và hình học, không phải kiểm thử
IndexedDB thật, trình duyệt ngoại tuyến, cloud sync, điện thoại hay toàn bộ
mọi tọa độ có thể có. Tệp kiểm thử:
`tests/world-save-compatibility-matrix.test.ts`.

## Kết quả cục bộ

- 16/16 ca ma trận PASS.
- Typecheck và lint PASS.
- Bộ unit test đầy đủ 221/221 PASS; không chạy Chromium hay build production trong batch này.
