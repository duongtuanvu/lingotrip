# Tiến độ RPG02

- B01 đã vào main `dae135f` qua [PR #41](https://github.com/duongtuanvu/lingotrip/pull/41), [CI đã qua](https://github.com/duongtuanvu/lingotrip/actions/runs/48078803000). Core có catalog, giao dịch và migration v1.
- B02 nhánh `feature/rpg02-b02-inventory-pickup-ui`: pilot nhặt và trả túi theo quyền sở hữu thật, UI, lưu và hồ sơ cũ. Không đánh dấu merge trước khi kiểm tra GitHub. Xem [giới hạn](KNOWN_ISSUES.md).
- Sau B02, bắt đầu RPG03 khi nghiệm thu vòng nhặt – giữ – giao. Các UI giao dịch tổng quát (cửa hàng/thả/dùng) được thêm vào lúc sự kiện cần chúng; engine đã có lệnh kiểm thử ở B01, không tuyên bố các menu đó đã tồn tại.
