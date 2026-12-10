# I12-B03 · Hồi quy NPC, đồng hồ và hiệu năng theo phạm vi

Kết quả cho runtime đã merge ở [#371](https://github.com/duongtuanvu/lingotrip/pull/371), `501f74a` (không đổi gói từ #369). Chạy Chromium desktop và mobile mô phỏng 375 px; không chạy lại toàn bộ `main`.

| Phạm vi                                                                   | Kết quả              |
| ------------------------------------------------------------------------- | -------------------- |
| I01: Web Locks hai tab và mở lại offline với đồng hồ lưu đúng             | 4/4                  |
| I01: dừng/đổi giờ qua mốc hết ca và xin xác nhận                          | 4/4                  |
| I03: quan sát nghỉ trưa, vị trí sau tải lại và tránh va chạm              | 4/4                  |
| I03: cửa thật, Lâm rời xưởng và quay lại ở ca sau, không nhân NPC         | 4/4                  |
| I04: chọn nhãn, đọc, trả nhãn rồi đứng yên; lưu cũ không đổi              | 2/2 sau khi sửa test |
| I05: hai NPC ở sân bay trò chuyện, tạm dừng/tiếp tục, hỏi hướng và rời đi | 4/4                  |

Bài I04 cũ một lần bỏ lỡ trạng thái trả nhãn chỉ tồn tại khoảng 660 ms vì chụp ảnh trước khi kiểm tra. Bản sửa ghi đúng chuỗi chuyển động thực từ canvas trước khi chụp ảnh và vẫn yêu cầu quan sát đủ mọi bước, giữ nguyên kiểm tra ví/tiến độ. Desktop và mobile đều đạt; không sửa gameplay để làm bài test pass.

[Phép đo Bắc Hải](PERFORMANCE.md) gồm 6 lượt trên ba viewport, số liệu frame-gap, heap JS, tài nguyên và ảnh. Mẫu 320 px dọc có đuôi dài hơn desktop trên Cloud Computer dưới tải chung. Không dùng để suy ra FPS điện thoại, bộ nhớ GPU hoặc đạt mục tiêu production.

B02 đã chứng minh một vòng văn phòng → ngủ → Bắc Hải trên một hồ sơ. B03 bổ sung bằng chứng từng cơ chế. Còn một lượt nghiệm thu kết hợp bắt đầu ca, đồng hồ chạy/dừng, hội thoại NPC và tương tác chủ động trong ca trước khi chốt Phase I; không dùng kết quả chạy rời để tự coi đã đủ lượt kết hợp. Phát hành vẫn cần kiểm thử thiết bị thật và phê duyệt riêng.
