# Next Action · ACTIVE

- **Phase / batch:** D02/D03/D04: nhân vật, môi trường và animation sau bộ so sánh D01; Phase B engineering tiếp tục chạy một lượt trên `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e`.
- **Branch:** `feature/e1-logistics-workplace-preview` từ main `b9b37a3`; next: Store, A/B/C, NPC tại bàn và Lab UI theo checkpoint hiện hành.
- **Last verified source checkpoint:** PR #201 / `c5f1510` là mốc runtime đang kiểm thử; #203 / `9b4c940` đã chốt bỏ C, bắt đầu D. Không lấy pass từ SHA khác.
- **Next eligible action:** Đã có [bảng concept A/B/C](art/evidence/d01-lobby/matched-style-comparison.jpg), chưa phải đồ họa chơi được. [Căn hộ kỹ thuật](../tools/visual-lab/TEST_EVIDENCE.md) đã qua PC/375px mô phỏng. Đã qua luồng phố/lối qua đường/cửa kính, đã có quán thử; còn phạm vi cửa hàng/văn phòng và mở rộng lựa chọn trong Character Studio, mở rộng biến thể/animation; không dùng đầu hình làm bằng chứng Gate 1. Dùng asset tự tạo, kiểm tra chân chạm sàn, lưng nội thất tựa tường, scale và che khuất. Sau D dựng E1 riêng, chạy browser thực tế và chuẩn bị hồ sơ Gate 1. Kết quả RC B cập nhật song song; không lặp full suite do merge tài liệu.
- **Phạm vi D bổ sung (quyết định chủ dự án):** D05 Game-first UI Redesign và D06 Immersive Interaction UX theo [spec](art/GAME_FIRST_UX.md). Giữ batch D02/D03/D04 đang triển khai; phối hợp D05/D06 sau hoặc song song nếu độc lập, không ghi đè nhánh đang làm. Hoàn thành cả hai trong Lab trước E1/Gate 1; Gate 1 duyệt art + UI/UX. Không đổi gameplay/HUD mặc định.
- **Phase C đã bỏ:** Không tích hợp MiniMax, không cần key, không chờ quota hay nhà cung cấp. Có thể dùng tiện ích asset trung lập phục vụ trực tiếp D/E1.
- **Blockers:** Kiểm thử máy thật / VoiceOver / GPU-FPS vẫn BLOCKING_RELEASE, không chặn D. Xem [BLOCKERS](BLOCKERS.md).
- **Approval:** Gate 1/2/3 và Production PENDING. Không đưa art mới vào mặc định hoặc triển khai RPG/Life runtime thay roadmap.
