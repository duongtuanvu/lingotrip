# Phê duyệt · ACTIVE

| Gate | Trạng thái | Bằng chứng phải gửi | Chỉ mở khóa |
|---|---|---|---|
| 1 — Art Direction + UI/UX | APPROVED — B, E2 only | Link E1 độc lập; screenshot và video gameplay thật; A/B/C cùng chủ đề, ưu/nhược điểm, pipeline, giới hạn, phép đo ban đầu; D05 HUD theo viewport, D06 hội thoại NPC, thẻ đồ vật, học sâu và bằng chứng desktop/mobile/touch/keyboard | E2 pilot, không đổi default toàn app |
| 2 — Gameplay Pilot | APPROVED — nhà hàng v7 | Link E2 chơi thật; so art, animation, UI/UX, tương tác, quest, learning, save và performance | Chốt chất lượng pilot; không tự mở E3 |
| 3 — Global Rollout | APPROVED — từng map, giữ bản cũ | Người dùng nói rõ cho phép áp dụng toàn app, với phạm vi và fallback | E3 từng map, không deploy |
| Production | PENDING | Quyền phát hành rõ ràng và checklist kỹ thuật/thiết bị thật | Chỉ phát hành bản và phạm vi đã duyệt |

Mỗi lần duyệt ghi người duyệt, nguyên văn phản hồi hoặc liên kết, thời điểm, phiên bản preview, SHA, phạm vi. Im lặng, test PASS hoặc thích một ảnh không phải phê duyệt. Thay đổi đáng kể phải xin duyệt lại.

## Gate 1 — quyết định đã ghi nhận

- Chủ dự án: Dương Tuấn Vũ. Phản hồi: “Duyệt B cho E2”, lúc 08:35:37 ICT, ngày 2026-12-10.
- Bản xem riêng được duyệt: E1 #242, commit `16af9440c536b9131a4df9a32e7a6437fd9081f8`; [hồ sơ #243](../tools/visual-lab/review/gate/GATE_1_REVIEW.md).
- Phạm vi: thử **B · Tinh tế** trên một khu vực gameplay hiện có. Không đổi đồ họa mặc định, không mở E3, không phát hành.

## Gate 2 — nhà hàng Bắc Kinh v7

- Chủ dự án Dương Tuấn Vũ: “ok rồi đấy. tiếp tục đi”, lúc 12:03:17 ICT, ngày 2026-12-10, sau khi nhận kết quả sửa bảng gọi món trên v7.
- Bản được duyệt: E2 nhà hàng v7, SHA bản thử riêng `5165739ec01c40da9b4a2b299aa0d96d510dee01`. Đây không phải commit của nhánh main. Xem [hồ sơ đối chiếu](phases/e2/CARTOON_REVIEW.md#v7--kết-quả-duyệt).
- Phạm vi: nghiệm thu bản chơi thử nhà hàng, gồm đồ họa Cartoon và luồng ngồi, gọi món, ăn, trả tiền với bảng cạnh nhân vật. **Không** cấp quyền áp dụng toàn sản phẩm hoặc phát hành production.

## Gate 3 — mở rộng theo từng map

- Chủ dự án chọn “Duyệt áp dụng toàn game”, 12:09:20 ICT, 2026-12-10, đối với hướng nhà hàng v7 `5165739ec01c40da9b4a2b299aa0d96d510dee01`.
- Phạm vi: triển khai phong cách đã duyệt theo từng map, bắt đầu chợ Bắc Kinh, khách sạn và ga; giữ cách quay về bản trước. Batch có thể làm song song nhưng mỗi PR chỉ một map. **Production vẫn PENDING.**

## Phase F — hai mẫu bước đi Life đã duyệt

- Dương Tuấn Vũ, 2026-12-10 (ICT): “Ổn rồi đấy. Làm plan tiếp theo đi” sau clip F06 đa hướng quay trong khách sạn Bắc Kinh.
- Bản thử dựa trên main `377713ca2569a2dd0989a9a658d03c360942132d`; clip so sánh F06 trước/sau, xem cùng góc và tỷ lệ.
- Phạm vi: hai lựa chọn Life, nữ tóc búi công sở và nam tóc vuốt trang phục thường ngày, cùng bản xem góc để đối chiếu. Giữ nguyên sáu atlas còn lại và chế độ du lịch. Không cấp quyền deploy thủ công hay mở khoá phát hành production.
