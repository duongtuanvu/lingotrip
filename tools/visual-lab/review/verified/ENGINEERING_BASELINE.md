# Phase B · Hồ sơ kiểm thử RC 2.5D

Phạm vi: `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e` (#201).
Đối chiếu 1.086 blob của source với cây Git và giữ đúng lockfile. Chạy
từ 23:26 UTC ngày 09/12 đến 00:31 UTC ngày 10/12, không áp kết quả
cho main #229 hoặc phiên bản production chưa xác minh.

| Hạng mục | Kết quả trên SHA cố định |
|---|---|
| Typecheck, lint, format, validate, build | Exit 0 từng lệnh |
| Node | 289 đạt |
| Offline package | 14 cặp layered/legacy, 2 nội thất riêng, 152 URL precache khớp byte tĩnh; kiểm tra bypass API đạt |
| Worker integration và D1 local | Exit 0; 3 migration local; không đổi dữ liệu production |
| Linux WebKit | 4 smoke đi lại và 2 smoke service worker đạt |
| Chromium client, lượt ban đầu | 524 ca dự kiến. Executor gián đoạn sau khi bắt đầu ca 307. Không có JSON tổng kết; không ghi tổng PASS cho phần này. Log gốc có 1 lỗi reweigh quả táo. |
| Chromium client, chạy tiếp | Chỉ 218 ca từ ca đang chạy dở đến cuối, đúng danh sách gốc: 213 đạt, 3 bỏ qua như dự kiến, 2 lỗi gốc. |
| Chromium + Worker/D1 local | 145 đạt, 3 bỏ qua như dự kiến, 0 lỗi; exit 0. |

## Lỗi gốc và chạy lại đúng ca

- Cân lại táo 500 g desktop: kiểm tra hiển thị thất bại trong lượt gốc;
  chạy lại đúng ca trên cùng bản dựng 2/2 đạt. Chưa xác định nguyên nhân.
- Bước chéo lui của nhân vật nam 375 px: trace cho thấy trang Chromium
  đóng khi đang đọc tọa độ camera, trước thao tác bước chéo. Timeout
  gốc được giữ. Chạy lại đúng test 3/3 đạt, gồm kiểm tra hướng/bước.
- Taxi sân bay và tải lại 375 px: trace báo `Target crashed` khi đang
  đi tới điểm đầu, trước thao tác lên taxi và tải lại. Chạy lại đúng
  test 3/3 đạt, đi taxi sang đúng nơi và tải lại. Nguyên nhân sâu
  hơn khiến Chromium đóng chưa xác định. Không suy ra OOM/GPU.
- Hai bản test mobile khớp hash với mã đính kèm trong trace; replay
  dùng nguyên byte build và không sửa ngưỡng/expected.

SHA-256 bằng chứng được giữ riêng: lượt gốc
`c53f5df5e4ac0f94b0fa76aaac67751e2a55a2cda70dfdff3a12b528d002e803`;
JSON client bù
`d32fd13236355730b70ddf499299a8b513747b4dabe02738ebcb7340b4f556da`;
JSON Worker
`ea625bfb76468d3b357ab2c7299f5e08fc8c25d5ddab8462e572336ee54b69dd`.

## Trạng thái

Đã chạy xong chuỗi xác minh đã chốt và kiểm lại lỗi đúng phạm vi; không
tìm được lỗi gameplay tái hiện trong ba ca này. Không tuyên bố một
lượt Chromium client xanh trọn bộ vì lần đầu thiếu báo cáo cuối.
Không lặp full suite cho từng thay đổi tài liệu, art hoặc tooling.
Kết quả này không chặn D/E1 độc lập.

**Production UNVERIFIED / BLOCKING_RELEASE**: iPhone Safari, PWA mở từ
Home Screen, Android Chrome trên máy thật, offline thật, VoiceOver,
FPS/GPU memory và tải duy trì chưa được nghiệm thu. Không dùng WebKit
Linux làm thay bằng chứng máy thật.
