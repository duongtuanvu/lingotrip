# Tiến độ RPG04

- B01 đã vào main tại `e0d498d` qua [PR #45](https://github.com/duongtuanvu/lingotrip/pull/45), [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48092855762).
- B02 nhánh `feature/rpg04-b02-market-event-adapter`: event thẻ thử trái cây được định nghĩa bằng JSON, điều phối qua bus/registry cũ. Đã MERGED qua [PR #46](https://github.com/duongtuanvu/lingotrip/pull/46) vào `8b59a9d` sau khi CI xanh.
- Sau khi pilot qua CI, kiểm tra merge và sang RPG05-B01. Các action ngoài pilot và trao thưởng từ dữ liệu mở rộng với engine liên quan; không coi event library hàng loạt đã tồn tại.
