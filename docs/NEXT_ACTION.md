# Next Action · ACTIVE

- **Phase / batch:** G03 đã nối đồng hồ và nút chờ vào Đi thử Life. F04/F06 đã merge ở #277 (`18165f7`).
- **Baseline F03 đã xác minh:** [PR #274](https://github.com/duongtuanvu/lingotrip/pull/274), `fc3b3b1`. Gói `index-SnK6znDE.js` đã được xác nhận trên web; build cục bộ của batch kiểm thử F05 khớp gói này.
- **E3 đã merge:** đơn táo #267 (`afc35ff`), vé mẫu Đông Trực Môn #270 (`cc8e478`) và nhận phòng #269 (`c422bc1`), có kiểm thử cục bộ theo từng bước ghép. Xem [checklist](ROADMAP.md#phase-e3-checklist-batch) và [kết quả](PROGRESS.md#các-batch-e3-sau-v4).
- **Next eligible action:** G04: tính lịch tuần theo vai trò và giờ trong game; có ca hiện tại, ca kế tiếp, ngày nghỉ. G05 chuẩn bị thu–chi Life dựa trên ví hiện có, không nối thanh toán hay ghi vào Travel. Không deploy production.
- **Phase F:** F01 [#265](https://github.com/duongtuanvu/lingotrip/pull/265) có hồ sơ Life lưu riêng trên thiết bị, không phải runtime Life Simulation. [Checklist Phase F](ROADMAP.md#phase-f-checklist-batch); F02-B01 lưu kiểu tóc/trang phục; F02-B02 có bốn điểm bắt đầu và vị trí Life tách riêng. Studio riêng là tham chiếu hình ảnh, không thay bằng chứng tích hợp. F03 không bao gồm pose ngồi/ăn hoặc phát hành production.
- **Approval:** Gate 1 duyệt B cho E2; Gate 2 duyệt nhà hàng v7 trong bản thử riêng; Gate 3 cho phép áp dụng theo bản v4 đã duyệt. **Production PENDING.** Merge code không phải nghiệm thu production.
- **Blockers:** Phase C đã bỏ. Máy thật (bao gồm Safari/iPhone, Android, PWA và offline), VoiceOver, GPU/FPS và hiệu năng duy trì trên thiết bị thật chưa xác minh; chặn phát hành, không chặn công việc kỹ thuật độc lập. GitHub Actions gặp giới hạn thanh toán, không ghi CI PASS hoặc bỏ qua branch protection. Xem [BLOCKERS](BLOCKERS.md).
