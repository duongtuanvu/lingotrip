# E2-04 · Thử 3D cartoon tại nhà hàng Bắc Kinh

**[Mở bản xem riêng](https://lingotrip-restaurant-pilot.stripedcurry8.chatgpt.site)** rồi chọn **Thử 3D** hoặc **Bản hiện tại**. Cả hai giữ cùng tiến độ trên Site riêng; không đọc hoặc ghi dữ liệu game production.

Chủ dự án thích nền be sáng và bố cục hiện có hơn phương án B lạnh. Rà soát mới giữ sàn và lối đi nguyên bản, đổi nhẹ tường sang xanh ngọc nhạt và dùng màu khác biệt cho thiết bị. Dựng lại bốn vật dụng nguyên bản (tủ món nóng, xe ấm trà, POS có máy in hóa đơn, nồi cơm điện có muôi) bằng Blender. Bóng, hình chiếu 31 × 22, điểm chạm sàn, vùng va chạm, câu thoại và giao dịch nhiệm vụ không đổi. Giao diện HUD opt-in thêm viền sáng và bóng chìm/nổi, không thêm chuyển động hay che nút; không xuất hiện ngoài nhà hàng hoặc trong bản Hiện tại.

Đây là **diện mạo 3D cartoon**, không phải engine 3D tự do: Phaser 2.5D hiển thị ảnh đã render từ model 3D; không xoay camera, không thêm API hoặc phụ thuộc cập nhật. Tấm so sánh được chụp trên game đang chạy tại cùng vị trí (6,10; 2,40), desktop/375px. Ảnh bốn mẫu cận cảnh là ảnh render mô hình, không phải ảnh chụp gameplay.

## Bằng chứng
- Build/typecheck, scoped ESLint, 6 Node, 12 ca Chromium desktop/375 px trên bản hiện tại và bản thử cho quest, cửa, lưu/mở lại, offline và legacy fallback. Không có Worker trong scoped run; dùng nội dung học local dự phòng. Typecheck đầu phát hiện thiếu khung texture trên union; đã sửa bằng khai báo kích thước riêng cho cả hai nhóm.
- 12 lượt Chrome tải bản riêng và đối chiếu: nút đổi bản, giữ điểm đứng, không phát sinh lỗi trang/horizontal overflow, HUD áp đúng scene, 7 tài nguyên hình ảnh thực sự được tải ở bản thử với service worker tắt, 0 ở bản hiện tại. Bốn ảnh chính và hai ca tương tác tủ món nóng (desktop/mobile). Chưa test thiết bị thật. Không có tuyên bố hiệu năng từ lần kiểm thử này.
- Render 576 px RGBA/WebP, bốn mẫu thêm 94.856 byte tổng, chứa trong gói offline hiện tại theo bộ lọc có sẵn. Source `tools/visual-lab/authoring/restaurant-kit/render-restaurant-detail.py`; truyền `--base <.../authoring/render-trial.py> --out <đường dẫn trống>`. Bộ dựng và dữ liệu hình chiếu là nguyên bản của dự án.
- Runtime `d3fcc64d72af0e8479bec4c10500fe7507b20757`, gói Sites chủ dự án `19ea0a03e71373ec9ab2ad3c24c7d908bbee392c`, SHA-256 `0bbbfee7c93ad9736cf9590af39c888c07012566ae97f084da40eb4b9d05d954`. Native Sites xác nhận thành công v2 và quyền chỉ chủ dự án. E1 Lab và production không đổi.
- Gate 2 bản trước **chưa duyệt**. Gate 2 mới chờ phản hồi; không mở E3 hoặc production.

## v7 — Kết quả duyệt

Bản thử v7 tách riêng giữ so sánh Cartoon với bản hiện tại. Nội thất sáng và 13 vật dụng có thiết kế riêng; thêm zoom, chạy, nhảy và luồng ngồi/gọi món/ăn/trả tiền. Bảng gọi món và hóa đơn được đặt trong sân chơi, cạnh nhân vật, không đẩy canvas xuống trang. Ví và bữa ăn giữ nguyên khi tải lại; hỏi và đợi NPC đồng ý trước khi bắt tay.

Đã xác minh gói v7 tại `5165739ec01c40da9b4a2b299aa0d96d510dee01`: build/typecheck, 22 Node và toàn bộ luồng bữa ăn trên Chromium desktop và 375 px giả lập, gồm giữ vị trí trang và chống trừ tiền hai lần. Không suy rộng sang Safari iPhone thật, production, hoặc hiệu năng thiết bị thật. Đây là bằng chứng cho gói preview riêng, không phải kết quả kiểm thử của main hay phê duyệt phát hành.

Chủ dự án nghiệm thu E2 v7 ngày 2026-12-10. Xem [biên bản Gate 2](../../APPROVAL_GATES.md#gate-2--nhà-hàng-bắc-kinh-v7). Gate 3 chưa duyệt.
