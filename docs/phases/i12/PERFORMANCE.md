# I12-B03 · Đo hiệu năng và điều khiển tại Bắc Hải

**Checkpoint:** main `29257f2e6a3cfd4148d60d272bc103438f863c8a` ([#370](https://github.com/duongtuanvu/lingotrip/pull/370)). Gói tĩnh được sao chép nguyên trạng từ build #369; #370 chỉ sửa tài liệu, ảnh bằng chứng và test. Tệp khởi động `assets/index-DT0lB9Yj.js` có SHA-256 `0e3e6b0cc35d08d769f62bda80492cedbe1cf26305de129e73d19822fd07d265`.

## Phép đo và kết quả

- Máy Cloud Computer Debian Linux x64, CPU AMD EPYC 9V74, 9 CPU logic khả dụng; Chromium headless 141.0.7390.37, ANGLE/SwiftShader (đồ họa phần mềm). Dùng preview tĩnh trên loopback, không nối Worker từ xa. Mỗi cấu hình có context mới.
- Hồ sơ Life mẫu ngày thứ Bảy lúc 11:00. Chờ canvas layered và điểm tương tác của Marta, làm nóng 1,5 giây, lấy mẫu khoảng cách giữa các callback `requestAnimationFrame` trong 4 giây đứng yên, tiếp theo 4 giây sau khi nhận lời mời và trong lúc người chơi đi về phía điểm ngắm hồ. Cửa sổ hoạt động gồm cả thời gian đi và khung đã dừng nếu nhân vật đến đích sớm.
- Map khai báo 20 đối tượng gốc, trong đó có một NPC Marta; bản layered bổ sung năm vật trang trí. Phép đo có một NPC chuyển động và nhân vật người chơi, không phải phép thử mật độ cao. Xác minh cùng một điểm Marta đổi tọa độ, nhân vật người chơi đến điểm giữa đường và nhận lời qua nút thật. Chuột và phím A ở desktop, touchscreen.tap ở hai viewport touch; không thấy tràn ngang viewport trong cả ba mẫu. Không thay viewport của thiết bị thật.

| Viewport CSS / DPR             | Canvas backing | Đứng yên p50 / p95 | Hoạt động p50 / p95 / p99 | Khoảng hoạt động >33,3 ms | JS heap đã dùng đầu → cuối |
| ------------------------------ | -------------: | -----------------: | ------------------------: | ------------------------: | -------------------------: |
| 1440 × 900 / 1                 |     1206 × 677 |     16,7 / 33,3 ms |     16,7 / 33,3 / 66,7 ms |                  16 / 202 |           11,35 → 11,59 MB |
| 320 × 740 / 3 (dọc mô phỏng)   |     858 × 1326 |     16,7 / 66,6 ms |    16,8 / 99,9 / 216,6 ms |                  35 / 116 |           14,75 → 11,16 MB |
| 740 × 320 / 3 (ngang mô phỏng) |     1230 × 690 |     16,7 / 33,4 ms |     16,7 / 50,0 / 83,3 ms |                  24 / 174 |           15,22 → 16,04 MB |

- Lượt trên bắt đầu khoảng 18:56:34 UTC ngày 10/12 và đo khi có các batch kiểm thử khác trên cùng Cloud Computer; tải hệ thống chia sẻ và raster phần mềm ảnh hưởng mạnh các đuôi p95/p99. Đây là nhịp callback nhìn từ trình duyệt, không phải thời gian vẽ thuần, kết quả FPS/GPU của điện thoại hoặc mức hiệu năng đảm bảo. Đặc biệt viewport dọc có khựng thấy trên số liệu; không đánh dấu đạt mục tiêu hiệu năng thiết bị.
- Heap từ Chromium CDP `JSHeapUsedSize`, dùng MB thập phân; đọc trước cửa sổ đứng yên và sau cửa sổ hoạt động + ảnh + 1,5 giây. Hai ảnh chụp heap ngắn chịu ảnh hưởng GC, không phải đo rò rỉ, bộ nhớ GPU, RSS toàn trình duyệt hoặc độ ổn định lâu dài.
- Gói tĩnh: 223 tệp, 7.971.263 byte chưa nén trên đĩa; tệp scene 1.364.485 byte, tệp khởi động 682.467 byte. Mỗi lượt ghi 45 resource same-origin: 6 mã/CSS (2.369.152 byte body), 39 ảnh (861.871 byte body), tổng 3.231.023 byte body và 3.244.523 byte transfer ghi nhận. Số tải loopback không đại diện Cloudflare, cache đã dùng, hoặc kết nối di động.

## Lượt lặp lại cùng cấu hình

Chạy 18:57:45–18:58:32 UTC (10/12), ba viewport đều hoàn thành. Load average 1 phút ở đầu/cuối là 7,19/7,41; không coi đây là mẫu máy rảnh. Kết quả minh họa độ dao động của máy chia sẻ:

| Viewport   | Hoạt động p50 / p95 / p99 | Khoảng hoạt động >33,3 ms | JS heap đã dùng đầu → cuối |
| ---------- | ------------------------: | ------------------------: | -------------------------: |
| 1440 × 900 |     16,7 / 33,4 / 50,0 ms |                  18 / 205 |           11,30 → 15,34 MB |
| 320 × 740  |    33,3 / 50,0 / 133,4 ms |                  44 / 139 |           11,10 → 15,79 MB |
| 740 × 320  |     16,7 / 33,4 / 99,9 ms |                  30 / 184 |           16,24 → 17,98 MB |

Cả hai lượt đều ghi nhận đuôi khung hình dài hơn ở 320px dọc so với desktop. Đây là cảnh báo để kiểm tra thiết bị thật, không phải kết luận mức FPS hay nguyên nhân.

## Chạy lại

Dùng checkout riêng với `dist` đã build từ checkpoint và Node 24 có Playwright dự án. Chạy từ thư mục gốc (ảnh và JSON sẽ được ghi cục bộ):

```sh
CHROMIUM_BIN=/path/to/chromium-headless-shell \
LINGO_SHA=29257f2e6a3cfd4148d60d272bc103438f863c8a \
LINGO_REPORT=perf-results.json node scripts/measure-life-beihai.mjs
```

Script tự tạo HTTP server loopback và context Desktop, touch dọc và touch ngang; ghi số liệu thô kèm ảnh canvas sau khi đi. Nếu dùng browser mặc định của Playwright, có thể bỏ `CHROMIUM_BIN`. Chưa đo thiết bị thật, hiệu năng duy trì, GPU memory hoặc nhiều NPC chuyển động đồng thời. Các bằng chứng I12 khác về offline, giảm chuyển động, đổi ngày và đường đi thuộc các batch kiểm thử tương ứng; không suy ra nghiệm thu production từ phép đo này.

Số liệu gốc: [lượt 1](beihai-performance-first.json), [lượt 2](beihai-performance-repeat.json). Ảnh thật: [desktop](perf-desktop-route.webp), [dọc 320 px](perf-touch-portrait-route.webp), [ngang](perf-touch-landscape-route.webp).
