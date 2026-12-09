# Next Action · ACTIVE

- **Phase / batch:** A–B / kiểm chứng baseline 2.5D sau chuẩn hóa Phase 00.
- **Branch:** Phase 00 từ main `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e`; kiểm thử B ở snapshot cố định cùng SHA, không bao gồm thay đổi docs.
- **Last verified source checkpoint:** PR #201, `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e`. Full suite cũ chỉ áp dụng cho `8669e2b`.
- **Next eligible action:** Ghi kết quả thực tế B. Sửa và test đúng phạm vi nếu có lỗi thực. Khi B engineering đạt, tự chuyển qua C00 rồi C01–C03, D và E1; tận dụng phần không cần MiniMax trong thời gian chờ quyền/giá.
- **Blockers:** Điện thoại thật, VoiceOver, GPU/FPS/sustained performance là BLOCKING_RELEASE, không phải BLOCKING_DEVELOPMENT cho preview. MiniMax chưa được xác minh credentials/quyền gọi dịch vụ; không tiêu phí. Xem [BLOCKERS](BLOCKERS.md).
- **Approval:** Gate 1/2/3 và Production đều PENDING, chưa có preview được duyệt. RPG checkpoint lịch sử vẫn là #68; không nối lại runtime RPG/Life thay cho roadmap mới.
