# Phase D05/D06 — Game-first UI & Immersive Interaction UX

Status: PLANNED. This specification extends Phase D, not a new runtime release or approval. See [Next Action](../NEXT_ACTION.md) and [Approval Gates](../APPROVAL_GATES.md).

## D05 — Game-first UI Redesign

- Thiết kế game shell theo viewport, canvas chiếm không gian chính; không cuộn trang khi chơi thông thường. HUD nổi gọn: vị trí, minimap, ví, nhiệm vụ, nhật ký, sổ từ, túi đồ, cài đặt; chỉ hiện chức năng cần thiết. Fullscreen trình duyệt là tùy chọn, không bắt buộc. Dùng dữ liệu hiện có; giờ/ngày của Life Engine chỉ được mô phỏng và ghi nhãn trong Lab, không thêm runtime Life.
- Typography, icon, màu, panel, spacing, focus và trạng thái tương tác đồng nhất Modern Soft Chibi. Không che nhân vật, cửa, lối đi hoặc điểm tương tác. Desktop 1280×720, 375×812, 320×640 và tablet/landscape: không scroll toàn trang, không mất nút hoặc vị trí khi mở/đóng panel, resize/xoay; panel học sâu được cuộn nội bộ. Hỗ trợ chuột, bàn phím, touch, safe area, reduced motion, accessibility.
- Đầu ra: prototype chạy thật trong Visual Lab độc lập, ảnh/video và test theo viewport; không thay HUD mặc định của game. Giữ một HUD chung trong phép so sánh art A/B/C để không nhiễu kết quả.

## D06 — Immersive Interaction UX

- NPC: hội thoại ở dock dưới hoặc cạnh nhân vật, giữ thế giới và NPC nhìn thấy; chân dung đúng người, câu ngôn ngữ đích, phiên âm nếu phù hợp, nghĩa, nghe, lựa chọn trả lời và phản hồi. Chuyển lượt không nhảy scroll; có thể đóng/tiếp tục và giữ focus. Ẩn bài mẫu/giải thích dài khi đang trả lời, mở theo nhu cầu, không bỏ nội dung hay đổi logic chấm.
- Đồ vật: click/tap vật thật, đi tới điểm tương tác; thẻ nhỏ cạnh vật (hoặc dock thích ứng màn hình), icon đúng vật, từ/phiên âm/nghĩa, nghe/lưu, ví dụ tùy mở. Không bắt người chơi mở modal lớn cho một từ. Tránh label che mặt và vùng tương tác; Quanh đây giữ làm lựa chọn trợ năng, không thay tương tác trực tiếp.
- Học sâu: bảng lớn chỉ khi chủ động mở bài tập, giải thích, sổ từ/ôn tập; giữ dữ liệu và engine học, SRS, hội thoại/quest, ID, local save và quy tắc offline. Tận dụng component/contract hiện tại; nếu Lab dùng dữ liệu mẫu phải ghi rõ, không coi là bằng chứng tích hợp gameplay thật.
- Nghiệm thu: chạy thật chuỗi đi tới NPC → chọn câu → phản hồi → đóng → tiếp tục đi; tương tác đồ vật → nghe/lưu hoặc mở học sâu → quay lại game; kiểm tra desktop, 375/320px touch, landscape, keyboard/focus và không che mất hành động chính. Ảnh/video thực tế, ghi các giới hạn chưa kiểm tra. E2 mới tích hợp opt-in vào gameplay thật sau Gate 1.

D05/D06 là bổ sung bắt buộc của D, thực hiện trong Lab sau hoặc song song không xung đột với D02–D04. Không tự mở rộng sang runtime Life hay đổi UI/asset mặc định trước Gate 1/2/3. E1 phải cho chủ dự án duyệt đồng thời art, animation, UI và luồng tương tác; test PASS hoặc duyệt riêng ảnh concept không mở khóa E2.
