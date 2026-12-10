# G15 · Căn hộ mẫu ở phố Đông Thành

Trong **Đi thử Life** ở Bắc Kinh, cửa tầng trệt tòa nhà xanh tại Đông Thành dẫn vào căn hộ mẫu. Người chơi đi qua cửa, đi quanh giường, tủ, sofa, bàn trà và góc bếp; trở ra đúng lối vào trên phố. Đây là một khu riêng có mặt sàn, va chạm, cửa và các vật thể độc lập, không phải ảnh nền dẹt. Mỗi nơi dùng cùng phối cảnh layered Phaser. Vị trí trong nhà được lưu bằng định dạng Life hiện có và tải lại tại chính nơi đã đi.

Cửa chỉ xuất hiện trong Life Bắc Kinh với bản đồ nhiều lớp mặc định; Travel vẫn dùng bản đồ cũ, cùng va chạm và lối đi cũ. Danh sách bản đồ Travel và hồ sơ Travel không nhận căn hộ. London cũng không nhận bản đồ này. Có thể thăm miễn phí; chưa có hợp đồng thuê, không cấp hay trừ tiền, không tự tăng giờ. Giữ nguyên chỗ nghỉ khách sạn.

Vùng ở mẫu này kiểm tra không gian và hành vi ra/vào, chưa mô phỏng sinh hoạt trong nhà. G16 sẽ gắn lựa chọn thuê và dùng chỗ ở; không coi G15 là đã có tiền thuê, căn hộ riêng theo tài khoản hay thao tác ngồi/nấu ăn.

## Kiểm thử local

- Build, TypeScript, manifest và ESLint phạm vi thay đổi đạt. 20 Node đạt: nối được cửa và đồ vật, tránh va chạm, giữ Travel/London và lưu đúng phạm vi.
- 8 Chromium trên desktop và giả lập 375 px đạt (mở cửa thật, đi trong nhà, tải lại đúng vị trí, ra đúng phố mà ví/đồng hồ/Travel không đổi, cùng hồi quy Life và đường băng phố Đông Thành). 1 WebKit Linux 375 px đạt vòng mở cửa, lưu và ra phố.
- Bản kiểm thử trước phát hiện điểm đứng cạnh cửa đè lên chân cầu thang ga, pixel thao tác không ánh xạ tuyệt đối vào tọa độ và bộ tạo hồ sơ Travel đưa lượt Life về sân bay sau tải lại. Đã tách lối cửa, kiểm đúng vị trí thực đã lưu thay vì vị trí bấm quy đổi, và khôi phục đúng world từ save Life đã xác nhận. Không sửa test Travel trước đó.
- Chưa thử thiết bị vật lý hay production. Hai ảnh gameplay được chụp từ ứng viên local trên desktop và WebKit 375 px.
