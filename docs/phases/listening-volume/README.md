# Âm lượng của bản thu khi học nghe

**Phạm vi:** 26 bản thu từ vựng Phổ thông Bắc Kinh trong `/audio/zh-cn/`, bao gồm nơi sử dụng bản thu ở thẻ từ và bài nghe. Không đổi đường dẫn, tốc độ, lời đọc, nguồn hoặc mã nội dung. Không đổi nhạc nền, hiệu ứng, âm lượng hệ điều hành hoặc cách phát/dừng. Giọng đọc do trình duyệt cung cấp vẫn ở mức tối đa của Web Speech; trang web không thể khuếch đại giọng đó qua bộ lọc của sản phẩm.

## Đo tín hiệu

- Bản gốc có đỉnh thực từ **−1,9 đến −0,4 dBTP**. Nhân thẳng biên độ lên 2 lần (+6,02 dB) sẽ vượt trần trên cả 26 bản.
- Bản phát hành đưa mức đầu vào lên **2 lần**, lọc giữ đỉnh có nhìn trước, rồi kiểm tra lại tín hiệu **sau khi giải mã MP3**. Điều chỉnh giảm nhẹ riêng theo từng bản khi bộ mã hóa làm đỉnh vượt mục tiêu. Mọi bản cuối đều ≤ **−1,2 dBTP** theo phép đo FFmpeg.
- Độ to tích hợp tăng **1,3–4,6 LU** (trung bình **2,73 LU**); biên độ RMS tăng **1,28–4,40 dB** (trung bình **2,86 dB**). Không tuyên bố âm lượng đầu ra hoặc cảm nhận nghe lớn gấp đôi.
- Tất cả giữ đơn âm, 44.100 mẫu/giây và cùng số mẫu sau giải mã; không đổi nhịp hoặc chỉnh cao độ. Tương quan dạng sóng tại độ trễ bằng 0 là **0,9651–0,9898**, phù hợp với điều chỉnh biên độ mà không dịch lời đọc. Dung lượng MP3: **363.253 → 337.866 byte**.
- Xem `measurements.json` để đối chiếu từng file, bao gồm băm SHA-256 trước/sau. Phép đo dùng FFmpeg 7.1.6 và không thay cho thử trên điện thoại thật.

## Tái tạo

Lấy các MP3 gốc ở phiên bản trước thay đổi (xác minh trường `beforeSha256`), đặt riêng khỏi MP3 đầu ra, rồi chạy:

```bash
python3 docs/phases/listening-volume/remaster.py /đường-dẫn/mp3-gốc /đường-dẫn/kết-quả > measurements.json
```

Script tăng gain với bộ giữ đỉnh ở mức lấy mẫu 4×, không gọi API hoặc dịch vụ tạo giọng đọc để tạo thêm bản đọc. Nó kiểm tra đỉnh sau mã hóa, số mẫu, dạng sóng và việc mức RMS đã tăng. Dùng bản gốc để tái tạo, không remaster nhiều lần từ MP3 đầu ra. Cập nhật digest của **asset đã sửa** trong bảng nguồn, giữ nguyên nguồn/phiên bản gốc và ghi công. PWA sinh tên bộ đệm mới theo byte của bản build, không cần thay đổi logic cache để cập nhật audio.

## Kiểm thử tích hợp

- Baseline `8ce5f5b` (#311): build/TypeScript, kiểm toàn bộ 1.110 bản ghi và SHA-256 bản thu thuộc manifest, gói offline đạt. 2/2 Chromium desktop và 375 px giả lập mở từ 苹果 tại quầy rau quả rồi phát đúng bản thu ở tốc độ chậm qua giao diện thật. Browser test dùng dữ liệu công bố sinh từ source, không tuyên bố kiểm tra production hay iPhone thật.
