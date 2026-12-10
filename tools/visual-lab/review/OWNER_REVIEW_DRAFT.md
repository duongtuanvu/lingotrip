# LingoTrip Visual Lab: so sánh A/B/C và kiểm tra trước khi duyệt

**Bản nháp để chuẩn bị buổi duyệt E1. Chưa gửi yêu cầu phê duyệt.**  
Bằng chứng hiện có: ảnh Phaser/Playwright của PR #216, cùng căn hộ ở desktop
và màn hình cảm ứng mô phỏng 375 px. Ba lựa chọn giữ nguyên bố cục, camera,
điểm đứng của nhân vật, lối đi và vùng tương tác để dễ so sánh.

| Phong cách | Nhìn từ ảnh trình duyệt #216 | Điểm cần kiểm tra khi chơi |
| --- | --- | --- |
| **A · Soft Cozy Modern** | Tường kem, sàn gỗ tông mật ong, sofa xanh dịu. Đây là phương án ấm nhất, hợp căn hộ và quán cà phê. | Thử ban đêm xem tay nắm cửa và mép bàn có còn rõ trên nền ấm không. |
| **B · Premium Modern Chibi** | Tường xanh đá, sàn xám trung tính; hình sofa, bàn và cửa vẫn rõ ở 375 px. Hợp nhất với các cảnh thành phố và nơi làm việc. | Nền tối hơn A; cần xem phiên bản buổi tối có đủ sáng để thấy nhân vật và lối đi không. |
| **C · Stylized Urban Life** | Sàn xanh nhạt, tường xanh lạnh, tranh và gối có điểm nhấn san hô. Sáng và sắc hơn B. | Sàn và áo có thể gần tông nhau; thử khi nhân vật đứng cạnh mép tường, sofa hoặc dưới bóng. |

**Đề xuất: chọn B làm hướng thử chính.** Trên ảnh hiện có, B cân bằng tốt
giữa vẻ đô thị hiện đại và khả năng nhận ra đồ vật ở màn hình nhỏ. Đây cũng là
bộ có phạm vi đạo cụ và chuyển động đầy đủ hơn để làm mẫu. Có thể mượn ánh
sáng ấm của A cho căn hộ/quán cà phê nếu vẫn muốn phòng có cảm giác gần gũi,
mà không cần thay toàn bộ bảng màu.

A và C có vật liệu riêng được dựng lại cho nhân vật nam, sofa, cửa gỗ, mặt
tiền quán cà phê và bộ đi bộ bốn hướng. Nhưng nhiều đạo cụ vẫn dùng chung
ảnh hoặc hình học trung tính với B. Các ảnh Blender đẹp hơn dùng để xem
ánh sáng và vật liệu; khi quyết định, ưu tiên ảnh và video ghi từ chính bản
chơi thử. So sánh hiện tại chưa chứng minh ba phong cách đầy đủ như nhau
trong cả sáu khu.

## Gói bằng chứng đi cùng buổi duyệt

- **Link preview riêng và commit:** [điền sau khi mở và xác minh bản E1]. Bằng
  chứng #216: [ảnh desktop], [ảnh 375 px mô phỏng]. Ảnh cùng góc ngay trên
  bản gửi duyệt: [điền link]. Video chơi thật có cảnh vào cửa và tương tác:
  [điền link]. Không dùng clip Blender thay video chơi thật.
- **Phạm vi từng khu:** Studio, Phố hiện đại, Căn hộ, Nơi làm việc, Cửa hàng
  & Quán cà phê, Ánh sáng & Góc máy. [Điền trạng thái từng khu trên bản gửi].
- **Số đo ban đầu:** [điền trình duyệt/thiết bị, kích thước cửa sổ, điều kiện
  cache, dung lượng bản tải, thời điểm sẵn sàng chơi và đo nhịp khung hình].
  Không dùng nhịp callback hoặc ảnh chụp mô phỏng để kết luận FPS trên máy
  thật. Thiết bị thật và VoiceOver: [điền kết quả hoặc ghi chưa xác minh].

## Checklist xem bản chơi thử

1. Trong cùng căn hộ, đứng yên một chỗ rồi đổi A/B/C. So màu sàn, vùng sáng,
   bóng chân và độ rõ của cửa, bàn, sofa ở cả ngày lẫn đêm.
2. Trên desktop và điện thoại, thử đi vòng qua bàn và vào/ra cửa. Nhìn chân
   khi bắt đầu, dừng, đổi hướng; kiểm tra nhân vật không đi xuyên đồ vật
   hoặc bị che sai. [Điền video và kết quả].
3. Thử chọn nhân vật trong Studio, thao tác ở quán/cửa hàng và xem động tác
   làm việc tại bàn. Ghi rõ phần nào là thao tác được và phần nào chỉ là
   minh họa. [Điền video và kết quả].
4. Kiểm tra logic trò chơi gốc không đổi; preview không ghi đè tiến độ học.
   [Điền bằng chứng kiểm thử riêng]. Nếu vẫn còn lỗi cản trở, sửa preview
   và gửi lại trước khi yêu cầu duyệt.

Khi hồ sơ đủ, quyết định cần hỏi là **chọn A, B, C hay yêu cầu chỉnh thêm
cho hướng đồ họa**. Chọn hướng đồ họa ở E1 chỉ mở bước thử trong một cảnh
gameplay; chưa cho phép đổi toàn bộ trò chơi hoặc phát hành production.
