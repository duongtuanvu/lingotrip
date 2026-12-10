# E2 · Hồ sơ bản thử đầu (lịch sử)

Bản này được thay bằng [bản 3D cartoon](CARTOON_REVIEW.md) theo phản hồi của chủ dự án. Không được duyệt; link nguyên Site hiện mở bản mới.

## Bản để chơi
[Preview riêng, chỉ chủ dự án](https://lingotrip-restaurant-pilot.stripedcurry8.chatgpt.site). Chọn **Bản hiện tại** hoặc **B · Tinh tế** ở đầu trang; cả hai dùng cùng tiến độ bản thử. Mở bằng tài khoản ChatGPT của chủ dự án. Không ghi hoặc đọc tiến độ của website production.

- Đúng source game #245 / `a14b2639d9113f8101a7329833e4e09c4340c1eb`; bản gói native Sites `e67df8f133a7161db0439167eda479ebfe3115b0`.
- SHA-256 kho lưu `dee66e31eaaee5d083195f0daf27b5b7edf72eebe4c05febdeeb12c80d36efb2`. Native Sites xác nhận thành công, URL riêng và danh sách truy cập chỉ có chủ dự án. Không đổi E1 Lab hoặc phát hành production.

## So sánh
B dùng sàn đá xám, tường xanh nhạt, bàn đá bo tròn, ghế bọc xanh và quầy gỗ. Bàn/ghế/quầy là mô hình Blender nguyên bản render lại theo đúng phép chiếu của game; không dùng ảnh Lab ghép lên nền. Tinh chỉnh vật liệu không thay đổi tường va chạm, lối cửa hoặc vị trí tương tác. HUD chính, chuyển động, nhân vật, nội dung tiếng Trung/NPC, quest, lưu tiến độ và hệ thống chơi giữ nguyên để so sánh công bằng; công cụ chọn bản chỉ có trong preview. Phần còn lại của nội thất vẫn dùng props dự phóng từ game, chưa phải thay toàn bộ tài sản khu vực.

## Bằng chứng
- 6 Node, build/typecheck, scoped lint. #244: 12 Chromium lượt nguyên bản và B (desktop/375 px giả lập); #245: thêm 6 Chromium B sau khi đổi mô hình.
- Luồng thoại Cao Giai, thực đơn, chạm vào thân quầy, nhiệm vụ đổi món và nhận đúng một món quà, đi ra/vào cửa, lối đi, mở lại trạng thái, offline, fallback legacy. Không có thay đổi Worker/D1; scoped browser chạy nội dung dự phòng cục bộ khi không có Worker.
- 12 lượt tải mới gói riêng, 3 cho mỗi tổ hợp style × viewport. Đổi A/B giữ nguyên điểm đứng; không tràn ngang; Phaser chỉ tải ba WebP mới khi thử hướng B (đo với service worker tắt). Ảnh desktop và 375 px, clip 15,68 giây quay từ gói tương đương.
- Chromium loopback, thời gian từ điều hướng đến canvas sẵn sàng: desktop bản hiện tại 1,079–1,667 giây, B 1,283–1,435 giây; 375px bản hiện tại 1,063–1,342 giây, B 1,133–1,261 giây. p95 rAF lúc đứng yên ở 375px là 16,7–16,8 ms cho cả hai. 3 mẫu mỗi tổ hợp không đủ kết luận nhanh hơn. Đây không phải FPS thiết bị thật, mạng thật hay kiểm thử iPhone.
- [Số đo thô](results.json). Mã đóng gói không thay đổi đầu vào build chính. Đo cục bộ: `node tools/visual-pilot/verify-review.mjs <origin> <new-evidence-folder>`.

**Gate 2 PENDING.** Chờ xác nhận chất lượng **một** nhà hàng. Kể cả Gate 2 được duyệt cũng không mở E3 hoặc production.
