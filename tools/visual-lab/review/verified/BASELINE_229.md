# E1 Visual Design Lab · hiệu năng sơ bộ

Bản dựng local từ PR #229, `9f8351dd009d5e799a516e3174e899a233bca739`, `assets/lab-Bb836HNn.js`. SHA-256 của cây `dist` (đường dẫn đã sắp thứ tự + NUL + nội dung từng tệp): `89bc013c9725af5896ad499a17c97296a506b787faab8503d79333f54fe069bf`. Đây là fingerprint bản dựng local, **không phải commit**.

Chromium 158.0.8127.0 headless, Playwright 1.56.1, Phaser Canvas, Linux 6.18.64 x64, máy cloud báo CPU AMD EPYC 9V74 80-Core Processor, 9 luồng khả dụng và 9.73 GiB RAM nhìn thấy. Không khóa tải máy hay xác minh GPU độc lập.

Desktop 1.024×768, DPR 1; mô phỏng Pixel 7 375×812, DPR 2,625, touch enabled. Cả hai dùng cùng đầu vào phím thật của Playwright để so sánh tải render, không đo độ trễ chạm. Ba context mới cho mỗi profile, HTTP cache tắt, tải bản build qua loopback cổng ngẫu nhiên với HTTP không nén, mở phong cách Cozy rồi đổi Premium. Sau đó lần lượt vào Phố → Phòng khách → Khu căn hộ → Café → Workplace → Store. Mỗi phòng lấy mẫu sáu nhịp phím mũi tên đối xứng, mỗi nhịp 300 ms; yêu cầu tối thiểu 20 khoảng lấy mẫu có tọa độ nhân vật thay đổi.

## Khoảng thời gian giữa các callback rAF khi đang đi

Đơn vị ms. Mỗi ô là trung vị của ba kết quả p50/p95 từng lượt; n là khoảng số mẫu chuyển động/lượt. Các mẫu chặn va chạm hoặc mất chuyển động không bị lẫn vào nhóm này; nhóm toàn bộ thời gian giữ phím có trong JSON. rAF đo nhịp callback của trình duyệt; không chứng minh FPS xuất ra màn hình, CPU/GPU frame cost hay độ trễ đầu vào.

| Phòng | Desktop p50 / p95 | n Desktop | 375 mô phỏng p50 / p95 | n mô phỏng |
|---|---:|---:|---:|---:|
| street | 16.7 / 16.8 | 107–109 | 16.7 / 16.8 | 106–108 |
| apartment | 16.7 / 16.7 | 108–109 | 16.7 / 16.7 | 106–110 |
| annex | 16.7 / 16.8 | 108–109 | 16.7 / 16.8 | 105–110 |
| cafe | 16.7 / 16.7 | 106–107 | 16.7 / 16.7 | 105–108 |
| workplace | 16.7 / 16.7 | 106–108 | 16.7 / 16.7 | 105–108 |
| store | 16.7 / 16.8 | 106–108 | 16.7 / 16.8 | 107–109 |

P95 từng lượt trải từ 16.7 đến 16.8 ms. Không bỏ lượt chậm; tải máy cloud không cố định.

## Lượt tải và dung lượng tăng thêm

Dùng Resource Timing của Chromium. Chi phí của phòng là phần mới được tải **trong thứ tự thử ở trên**, không phải chi phí standalone từ trình duyệt trắng. Cột body là `encodedBodySize`; cột transfer là `transferSize` của Chromium, có ước tính overhead, không phải packet capture. Không dùng tải loopback để suy ra thời gian tải mạng thực tế.

| Pha | Lượt tài nguyên | Body (byte) | Transfer ước tính (byte) |
|---|---:|---:|---:|
| Cold load Cozy | 16 | 1,551,655 | 1,556,455 |
| Bật Premium | 11 | 199,242 | 202,542 |
| street | 0 | 0 | 0 |
| apartment | 5 | 49,456 | 50,956 |
| annex | 4 | 25,826 | 27,026 |
| cafe | 4 | 32,162 | 33,362 |
| workplace | 7 | 77,710 | 79,810 |
| store | 1 | 10,064 | 10,364 |

Không quan sát request HTTP(S) ra ngoài loopback. Playwright có phát sự kiện `blob:` nội bộ khi giải mã texture; đó không phải lượt truyền mạng và không được tính vào bảng trên. Stage này chưa kiểm thử thiết bị thật, iOS/Android PWA, tải mạng, pin, hoặc GPU/soak. Không dùng bảng này làm bằng chứng phát hành hay thay cho Gate 1.

Tái lập: `CHROMIUM_BIN=/path/to/chromium node bench.mjs <built-stage> results.json`, sau đó chạy `python report.py`. Script không thay đổi source Lab.
