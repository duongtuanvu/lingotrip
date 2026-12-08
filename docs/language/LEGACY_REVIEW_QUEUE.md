# Kiểm kê từ vựng hiện có

`node scripts/legacy-lexicon-review.ts` kiểm kê 68 mục P2 và 68 ví dụ, tách ba từ của bài sân bay. Nếu cần dữ liệu làm việc nội bộ, cung cấp một đường dẫn JSON duy nhất làm đối số. Công cụ không tạo phiếu ký, không tạo quyền reviewer, không đưa nội dung vào game.

`node scripts/check-beijing-pinyin.mjs <archive.gz> --evidence` đối chiếu cách đọc theo mục và ghi checksum. Kết quả khớp theo thành phần không phải khớp nguyên cụm. Chỉ bộ kiểm tra nguồn được thiết lập trong cổng phát hành mới đưa mục đủ điều kiện vào bản dựng.
