# Tiến độ LingoTrip

> **SUPERSEDED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](docs/NEXT_ACTION.md) cho trạng thái hiện tại.

> Ưu tiên hiện tại: [Immersive World Design UX00–UX09](docs/ux/MASTER_PLAN.md). RPG tạm dừng tại RPG06-B02 (#68); xem [điểm nối](docs/rpg/NEXT_ACTION.md).


**Luồng hiện tại:** [tiến độ RPG](docs/rpg/PROGRESS.md), [audit main](docs/rpg/BASELINE_AUDIT.md), [việc tiếp theo](docs/rpg/NEXT_ACTION.md). Các mục P0–P8 bên dưới là hồ sơ theo từng thời điểm, không dùng để suy ra trạng thái merge/deploy hiện nay.

- **P8:** [Hành trình tiếng Anh · London](docs/phases/p8/PROGRESS.md).

- **P7:** [Thế giới, âm nền và điều khiển cảm ứng](docs/phases/p7/PROGRESS.md).

- **P0 COMPLETED** cho phạm vi kiểm thử: `feature/p0-foundation`, commit nghiệm thu `442afd1`, [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/47974055599). [PR #1](https://github.com/duongtuanvu/lingotrip/pull/1) vẫn nháp, không merge/deploy.
- **P1 COMPLETED**: [feature/p1-china-world](https://github.com/duongtuanvu/lingotrip/tree/feature/p1-china-world). 10 khu Bắc Kinh, tuyến Airport Express/taxi, bộ đồ khởi hành, world map, NPC, 2 cảnh P0 vẫn dùng được.
- Kết quả và ảnh: [báo cáo P1](docs/phases/p1/TEST_REPORT.md), [ảnh](docs/phases/p1/SCREENSHOTS).
- Commit nghiệm thu P1: c0964c7b700763931133cf3d857f8e3dff9f08a6. CI: https://github.com/duongtuanvu/lingotrip/actions/runs/47974743738 (PASS).
- Tiếp theo: tiếp tục P2 từ vựng với nội dung có kiểm tra. Không tính bản đồ hư cấu là tài liệu du lịch thực. Không deploy, AI OFF.
- Cập nhật: 08/12/2026.

## P2 · Đạt chỉ tiêu bản kiểm thử

Bản 0.2.10 đạt 500 từ / 150 vật thể tương tác / 20 chủ đề, thêm 12 NPC và 26 bản thu có giấy phép. Đối chiếu 497 mục từ nguyên dạng và 3 cụm theo thành phần. Xem [báo cáo nghiệm thu P2](docs/phases/p2-completion/TEST_REPORT.md). Chưa xác minh điện thoại thật; chưa merge hoặc deploy.

## P2 · IN_PROGRESS

Nhánh kế thừa P1: `feature/p2-vocabulary`. Checkpoint A có thẻ từ theo vật thể, Pinyin/dịch, lưu từ, tự luyện không mic và bộ lọc. 12 thẻ, 12 điểm (10 vật thể + 2 NPC), 11 chủ đề. Không đánh dấu hoàn thành trước khi đủ 500 từ được kiểm tra, 150 vật thể, 20 chủ đề và audio có căn cứ. Xem [kế hoạch](docs/phases/p2/PLAN.md) và [kiểm thử](docs/phases/p2/TEST_REPORT.md).

Checkpoint B: đã tích hợp đồ họa Bắc Kinh hiện đại được duyệt và tăng lên 71 mục từ / 20 chủ đề / 22 điểm học (10 vật thể, 12 NPC). Mỗi điểm hỗ trợ nhiều thẻ và Sổ từ có tìm kiếm Hán/Pinyin/nghĩa. Kiểm tra phiên âm và test xem [báo cáo P2](docs/phases/p2/TEST_REPORT.md). Tiếp theo: tăng số vật thể học độc lập và bổ sung nội dung theo khu; chưa qua cổng P2.

## Điều chỉnh luồng học liệu

Bỏ Language Quality Gate, phục hồi 71 từ P2 và bài sân bay qua API. P2 vẫn IN_PROGRESS; audit ngôn ngữ không chặn phát hành. Không tự gán cấp HSK hoặc audio. Chưa deploy.

## FIX-01 · Kiểm thử nền tảng học liệu

Sau PR #14, bổ sung kiểm thử từ giao diện tới Worker đóng gói thật. Bộ test không dùng API giả này kiểm tra 71 từ qua 10 khu, hội thoại/bài tập sân bay và lưu Sổ từ sau reload. Test liên kết độc lập kiểm đủ 22 điểm học hiện có. Xem [báo cáo FIX-01](docs/phases/fix-01/TEST_REPORT.md). Không thêm gate; P2 chưa hoàn thành.

## FIX-02 · Mở rộng hành trình học

Giữ hồ sơ khi vượt 120 cuộc gặp, tải bài theo NPC/vật thể và mở Sổ từ xuyên khu. Không thay đổi nội dung công bố. Xem [kiểm thử qua Worker thật](docs/phases/fix-02/TEST_REPORT.md). P2 tiếp tục mở rộng vật thể và học liệu theo khu.

## Đồ họa · Chibi Cố Cung

Thêm nhân vật Nam/Nữ và cảnh Cố Cung theo ảnh mẫu đã chốt. Hồ sơ và trình chơi cũ được giữ nguyên; xem [phạm vi và kiểm thử](docs/phases/chibi-cast/TEST_REPORT.md). Việc tiếp theo trong plan: FIX-02, ưu tiên tránh mất hồ sơ sau 120 tương tác và phân tải học liệu theo điểm.

## Đồ họa · Phối cảnh Cố Cung trong game

Thay nền sa bàn ở Cố Cung bằng mặt sân chibi có thể đi và tương tác, giữ nguyên hồ sơ, Hứa Lan, điểm học và lối về Bắc Hải. Đây là bản thử cho một khu; các khu khác và FIX-02 giữ nguyên. Xem [kiểm thử desktop/mobile](docs/phases/palace-perspective/TEST_REPORT.md).

## Đồ họa · Phối cảnh thống nhất cho toàn hành trình

Dùng mặt sân/phố trong tranh chibi làm thế giới chơi ở 12/12 khu, giữ các điểm học và kết nối cũ. Không sử dụng lớp nền ghép của PR #17. Xem [kết quả kiểm thử desktop/mobile](docs/phases/world-perspective/TEST_REPORT.md).

## P3 · Hội thoại phân nhánh

Đã xây dựng 10/10 tình huống P3: nhận hành lý, nhận phòng, mua vé tàu điện, hỏi đường, gọi món, trả hàng, mua táo, hỏi chuyến đi thuyền, chuẩn bị tham quan và xin phép chụp ảnh. Mỗi tình huống có hai hướng xử lý đúng và có gợi ý khi chọn nhầm. Không dùng AI. Xem [tiến độ và kiểm thử P3](docs/phases/p3/PROGRESS.md).

## P4 · Học ngoại ngữ theo tuyến nhiệm vụ

Ba tuyến có 10 mục tiêu gắn với hội thoại P3, dẫn qua cổng đúng trên bản đồ, lưu tiến độ trên thiết bị và nhận huy hiệu khi xong tuyến. Xem [tiến độ P4](docs/phases/p4/PROGRESS.md).

## P5 · Luyện tập và ghi nhớ

Sổ từ có buổi ôn ngắt quãng, thẻ ghi nhớ, luyện đọc/nghe, chọn bản dịch, xếp câu và chơi lại tình huống P3. Lịch riêng trên trình duyệt, không đổi tiến độ P2/P4. Xem [tiến độ P5](docs/phases/p5/PROGRESS.md).

## P6 · Âm thanh và phát âm

Nghe từ có tốc độ chuẩn/chậm, bổ sung nghe câu ví dụ và hội thoại, dừng phát khi đổi lượt. Giữ các bản thu có ghi công và chỉ dùng giọng đọc cục bộ khi không có bản thu. Xem [tiến độ P6](docs/phases/p6/PROGRESS.md).
