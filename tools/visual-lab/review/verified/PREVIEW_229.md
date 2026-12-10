# Bản chơi thử riêng #229 · Chưa gửi Gate 1

Bản dựng từ `9f8351dd009d5e799a516e3174e899a233bca739`, fingerprint cây
dist `89bc013c9725af5896ad499a17c97296a506b787faab8503d79333f54fe069bf`.
Tách khỏi game đang chạy. Bản riêng đã triển khai; chỉ chủ dự án đăng nhập
ChatGPT mới được mở. Link và ảnh được gửi riêng, không đặt link riêng
trong repo.

- Căn hộ: đi qua cửa từ phòng khách, tới giường, bếp từ/bồn rửa, chậu
  rửa mặt và bồn cầu. Chưa mô phỏng dùng bếp, nước hay buồng tắm.
- Thử ngồi và đứng: bật `?sofa-study=1`, chọn B/Căn hộ và dùng Quanh đây.
  Chuyển động giữ lối đi ngoài vùng chắn; ưu tiên bảo toàn lối học sofa.
- Studio: hai trang phục cho cùng nhân vật nam. Mẫu công sở là tư thế tĩnh;
  không gán nhầm chuyển động của bộ thường. Giữ thử nghiệm nữ hiện có.
- Nơi làm việc: NPC trang phục riêng, chạm để nói chuyện, nội dung tiếng
  Trung/pinyin/tiếng Việt và ghi âm tại chỗ. Khung camera để người xem
  thấy cả hai nhân vật ở 320/375px.

Chụp cùng bản dựng: Chromium 158 Linux, desktop 1024×768 và emulated touch
375×812. Cả hai đi đủ 11 mốc từ phố tới căn hộ, ngồi/đứng, qua cửa bên, tới
bếp và khu tắm, trò chuyện rồi mở Studio. Có hai clip H.264 (28,48 s và
28,00 s), 22 PNG, không lỗi trang hoặc yêu cầu mạng ngoài localhost.
Đây là bản ghi từ canvas thật, không phải benchmark hoặc máy vật lý.
Xem [36 mẫu đo sơ bộ](BASELINE_229.md) cho bản này.
WebKit Linux 2215: 4/4 smoke trên **bản #226** trước khi bổ sung khu căn
hộ; không chuyển kết quả đó sang #229 hoặc gọi là Safari/iPhone thật.

Tái lập bản ghi bằng Chromium và FFmpeg:
`CHROMIUM_BIN=/path/to/chromium node tools/visual-lab/review/verified/record.mjs /path/to/checkout /path/to/new-evidence`.
Bộ thử đồng nhất A/B/C sống trong Lab; có phần tài nguyên chung, chưa phải
ba thế giới độc lập. Chưa mở E2, chưa thay production và chưa ghi phê duyệt.
