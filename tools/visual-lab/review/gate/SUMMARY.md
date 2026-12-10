# LingoTrip · So sánh A/B/C · CANDIDATE · CHƯA DUYỆT

Bản local `lingo-e1-combined-gate-candidate`, Chromium 158.0.8127.0; SHA-256 cây dist `6a412931e68f6ac927aa230977d5f185918981cf12089089572136840001ac63`. Chỉ ghi các tổ hợp đã chạy trên bản này. Không phải SHA commit hoặc kết quả máy thật.

Đi cùng tuyến: Park → ghế/đèn → sau/trước tán cây → ngày/tối → Phố → bấm cửa thật vào Căn hộ → ngày/tối. Điểm xuất phát và camera cố định khớp giữa A/B/C theo viewport; cặp ảnh trước/sau cây dùng click/tap cố định, chênh lệch tối đa 1 CSS px qua phép chiếu. Ảnh là screenshot trình duyệt từ Phaser, không dựng lại. Bản Park dùng chung một số đạo cụ.

## Tải và nhịp frame

Một lượt lạnh/tổ hợp (3 lạnh desktop + 3 lạnh 375 mô phỏng), loopback không nén. Mọi lượt đều boot **Park kiểu B**, mặc định theo flag; cột startup không phải thử lạnh độc lập A/C. Chuyển style A/C đo sau boot, gồm thao tác UI. Increment là số HTTP tài nguyên và encoded body bytes; không phải nén CDN. `data-ready` + canvas + hai rAF làm mốc first playable cục bộ. rAF chỉ lấy lúc tọa độ thay đổi, không phải FPS thật.

| Profile / style | Park B ready (ms) | Lượt / body byte lạnh | Chuyển style (ms) | Tải thêm khi đổi | Tải thêm khi vào Phố | Tải thêm khi vào Căn hộ | rAF p50 / p95 (ms), n |
|---|---:|---:|---:|---:|---:|---:|---:|
| desktop / cozy | 370 | 15 / 1,616,293 | 114 | 6 / 148,808 | 7 / 120,308 | 4 / 21,220 | 16.7 / 16.7, 447 |
| desktop / premium | 232 | 15 / 1,616,293 | — | 0 / 0 | 7 / 120,634 | 5 / 49,456 | 16.7 / 16.7, 447 |
| desktop / urban | 188 | 15 / 1,616,293 | 101 | 6 / 155,546 | 7 / 120,810 | 4 / 21,854 | 16.7 / 16.7, 446 |
| touch-375 / cozy | 213 | 15 / 1,616,293 | 96 | 6 / 148,808 | 7 / 120,308 | 4 / 21,220 | 16.7 / 16.7, 445 |
| touch-375 / premium | 209 | 15 / 1,616,293 | — | 0 / 0 | 7 / 120,634 | 5 / 49,456 | 16.7 / 16.7, 446 |
| touch-375 / urban | 207 | 15 / 1,616,293 | 96 | 6 / 155,546 | 7 / 120,810 | 4 / 21,854 | 16.7 / 16.8, 446 |

Không suy ra hiệu năng Safari/iPhone/Android thật, GPU, thời lượng pin, mạng hay độ trễ đầu vào. Không đồng nghĩa Gate 1 đã gửi hoặc phê duyệt.
