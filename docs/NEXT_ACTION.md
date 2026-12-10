# Next Action · ACTIVE

- **Phase / batch:** E3 có 16 PR theo map; xem [trạng thái từng map](phases/e3/STATUS.md). E2 nhà hàng v7 đã nghiệm thu.
- **Branch ghi nhận:** `docs/e2-v7-acceptance-e3-readiness`, từ main `071950ff4b7ce40cf44bd2c23e22b28aa78704a2` (#247). Bản thử v7 vẫn tách riêng; code v7 chưa vào main.
- **Last verified checkpoint:** Preview v7 `5165739ec01c40da9b4a2b299aa0d96d510dee01`; build/typecheck, 22 Node và Chromium desktop/375 px đạt trong phạm vi bản thử.
- **Next eligible action:** Hoàn tất kiểm tra bản ghép riêng, xử lý merge theo từng map chỉ sau khi xác minh không tự phát hành. Không mở Life Simulation hoặc production tự động.
- **Approval:** Gate 1 duyệt B cho riêng E2; Gate 2 duyệt nhà hàng v7; Gate 3 duyệt áp dụng từng map và giữ bản cũ; **Production PENDING**.
- **Blockers:** Phase C đã bỏ. Thiết bị thật, VoiceOver và GPU/FPS trên thiết bị thật chưa xác minh; chặn phát hành, không chặn chuẩn bị kỹ thuật. Xem [BLOCKERS](BLOCKERS.md).
