# Gate 1 · So sánh hướng đồ họa và UI/UX trong Visual Design Lab

**PENDING · Chủ dự án duyệt.** Bản Lab được dựng từ `16af9440c536b9131a4df9a32e7a6437fd9081f8`
(#242); checksum của cây dist là
`6a412931e68f6ac927aa230977d5f185918981cf12089089572136840001ac63`.
Chỉ chủ dự án có link riêng. Đây không phải đề nghị đưa art lên toàn game,
bật runtime Life, phát hành hoặc qua yêu cầu máy thật.

## Chọn theo trải nghiệm chơi, không chỉ ảnh render

- **A · Ấm:** gỗ và tường sáng ấm làm căn hộ/quán thân thiện. Một số đồ vật
  ít tách khỏi nền hơn ở kích thước nhỏ; xem thử cả ánh sáng tối.
- **B · Tinh tế (đề xuất):** vật liệu trung tính, nhân vật và đồ tương tác
  dễ tách khỏi sàn, hợp bối cảnh thành phố, nơi làm việc và mobile. Có thể
  mượn ánh sáng ấm của A cho nhà hoặc quán sau khi chốt hướng.
- **C · Đô thị:** mảng màu và tương phản sắc hơn, hợp ngoại cảnh. Bề mặt
  và áo sáng có thể gần tông nhau; giữ màu nhấn tiết chế ở phòng học.
- Một số vật thể dùng chung. Đây không phải ba bộ tài nguyên độc lập. Chỉ
  duyệt phạm vi mẫu đã chơi và hướng thiết kế, không suy thành cả tủ đồ hay
  mọi góc/pose, thành phố hoàn chỉnh hoặc tất cả thiết bị.

## Cách chơi thử

1. Dùng **Cài đặt → Màu mẫu** để xem A/B/C. Giữ cùng cảnh và mức zoom để so
   sánh; thử **Buổi tối** nếu muốn xem độ đọc rõ.
2. Mở **Mẫu thử** để vào các phòng trải nghiệm. Click/chạm vào sàn hoặc
   vật thể thật; có thể dùng phím mũi tên và menu **Quanh đây**.
3. Cử chỉ hội thoại: chọn **Mẫu thử → Cử chỉ hội thoại**, nói chuyện với nhân
   viên điều phối. Đây là cử chỉ ngắn, không đồng bộ khẩu hình với âm thanh.
4. Học sâu: chọn phòng Café, đến **Quầy gọi món**, trả lời thẻ trà rồi chạm
   **Học sâu**. Một ví dụ đầy đủ và một câu áp dụng có đáp án cố định dùng
   nội dung đã công bố. **Về quầy trà** giữ nguyên vị trí và khôi phục focus.
   Không lưu điểm, dữ liệu cá nhân hay dùng AI khi chạy.
5. **Studio** đứng riêng, có các tổ hợp tóc/trang phục/góc nhìn hữu hạn;
   các trạng thái chưa có tài nguyên không được ghép giả.

Ảnh và video được gửi riêng. Hai luồng video ghi canvas Chromium trên bản
này: (1) phố, cửa thật, căn hộ, sofa, các vật dụng, hội thoại và Studio
(2) hội thoại thật trong Workplace, ví dụ gốc ở Café và trở lại đúng quầy.
Kết quả là máy cloud và viewport mô phỏng, không phải máy vật lý. Test hiệu
năng chỉ đo local, không suy ra FPS thiết bị hay tốc độ đường truyền thật.

**Nếu duyệt, phạm vi duy nhất là E2 pilot:** lập một ca thử phần hình ảnh
đã chọn trên phạm vi nhỏ, chưa thay game mặc định. Mở rộng toàn app và
production vẫn cần quyết định riêng. Nếu chưa phù hợp, ghi rõ một cảnh,
vật thể, nhân vật hoặc thao tác cần sửa; không coi im lặng là phê duyệt.

## Bằng chứng và giới hạn
     
- [Đo và so sánh cùng tuyến trên đúng bản này](SUMMARY.md): 6 phiên
  Chromium desktop/375 mô phỏng; mỗi hướng có ảnh cùng camera/spawn,
  che khuất sau cây, thấy nhân vật phía trước, ngày/tối và bấm cửa
  thật vào căn hộ. Sai số dự kiến tối đa một pixel CSS ở điểm chụp;
  lần cuối đo được 0. Chỉ có một lượt cho mỗi hướng/viewport.
- Cold boot ở Công viên B trên loopback: 188–370 ms tới cảnh có thể
  chơi, 15 lượt tải, 1.616.293 byte HTTP body. A/C được đổi sau cùng
  lần khởi tạo B. rAF p95 16,7–16,8 ms khi tọa độ đổi; không phải
  FPS GPU hay thời gian tải qua mạng thật.
- Bản clip thực chơi 375px (27,64 giây) có SHA-256
  `fa583b31a7e08e52fa4876a4d07d4b28d253c5b23ad85441e127c1837eb2596a`;
  clip cử chỉ và Học sâu (8,32 giây)
  `c84327fb9ba3316bd88666ae6c54d916f459998e9827a2512b3075e1e3d0d790`.
  Hai clip và ảnh so sánh được gửi riêng, không phải ảnh Blender.
- Kết quả WebKit #237 có một lần trang tự đóng; test lại đúng ca 3/3
  trên #237. Không chuyển kết quả này thành PASS WebKit của #242.
  iPhone/Android thật, PWA offline, VoiceOver, GPU/FPS và tải lâu
  chưa nghiệm thu, vẫn chặn phát hành production chứ không chặn duyệt
  hướng thiết kế đi E2.
- Bộ công cụ `capture.mjs`, `board.py` và `record-education.mjs`
  chạy với Vite dist được pin theo checksum, không cần gửi dữ liệu
  người chơi. Phaser/React/TypeScript và Blender/WebP gốc; không có
  AI khi chơi, dịch vụ điện thoại hoặc dịch vụ thương mại.
