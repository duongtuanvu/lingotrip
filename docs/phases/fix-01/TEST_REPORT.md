# FIX-01 · Kiểm thử học liệu trực tiếp

Nhánh `fix/learning-foundation` tách từ main `bfd30c7` sau khi #14 đã merge. Kiểm thử local, không phải production. Chạy `npm run build && npm run test:e2e:worker` sau khi cài Chromium cho Playwright.

## Kiểm thử đã chạy

- API học liệu: 10/10 khu có từ vựng; hợp nhất theo đúng ID được 71 từ P2.
- Kiểm tra đủ 22 điểm học P2: mỗi NPC/vật thể giữ mọi ID từ vựng dự kiến.
- Desktop và viewport mobile 375: mở biển nhận hành lý, xem thẻ và phiên âm, lưu vào Sổ từ; mở NPC Lý Mai, đọc hội thoại và trả lời bằng câu tương đương; thấy lời giải; tải lại vẫn thấy từ đã lưu.
- Playwright lấy dữ liệu từ bản Worker thật do Wrangler đóng gói, chạy bằng Miniflare/workerd; không chặn request để trả dữ liệu giả.
- Giới hạn: chưa duyệt từng câu của toàn bộ 71 từ, chưa kiểm thử iPhone thật. Sổ từ hiện chỉ tra cứu từ của khu hiện tại.

## Nội dung sân bay

[Hướng dẫn đến của Sân bay Quốc tế Thủ Đô](https://www.bcia.com.cn/lkzndd.html) và [hướng dẫn của Cục Hàng không Dân dụng Trung Quốc](https://www.caac.gov.cn/INDEX/HLFW/HKLXCS/202303/t20230316_217602.html) xác nhận ngữ cảnh tra băng chuyền bằng số hiệu chuyến bay. Hai nguồn không cung cấp bản dịch tiếng Việt hoặc cả hội thoại trong game. Đối chiếu phiên âm từ vựng với [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict); không tự gán cấp HSK. Rà soát khi viết nội dung; không có gate ngôn ngữ ở build hay runtime.

## Rủi ro cho FIX-02

Cảnh sân bay hiện trả 28 revision; giới hạn 48 có ở cả API và giao diện. Bộ đọc hồ sơ cũng từ chối trên 120 tương tác: cần test tương thích để dữ liệu cũ không biến mất khi mở rộng. Không tăng giới hạn một cách tùy tiện trước khi đo kích thước hồ sơ và làm rõ quy tắc giữ dữ liệu.
