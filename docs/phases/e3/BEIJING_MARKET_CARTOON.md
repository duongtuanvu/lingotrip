# E3-01 · Chợ khu phố Bắc Kinh

Bản so sánh từ main #247: mở chợ với `?visual-style=cartoon`. Xóa tham số
để dùng bộ đồ họa hiện tại hoặc chọn `?marketLayout=legacy` để dùng renderer
cũ. Phần còn lại của game không đổi mặc định.

- Sàn đá sáng hơn, vẫn đọc được các dải lối đi và vạch ghép vật liệu.
- Ba vật dụng nguyên bản: cân điện tử màu xanh ngọc với mặt hiển thị, bàn đóng
  gói khung xanh với hộp giấy, bàn nếm màu đất nung với đĩa trái cây. Render
  Blender 3D theo trục 31×22 và cắt alpha quanh điểm chạm sàn. Tổng 47.178 B.
- Các vật dụng dùng đúng vị trí, vùng va chạm và ID cũ. Nếu một ảnh không tải
  được, scene dùng ảnh cũ của chính vật dụng đó. Không đổi save, kho đồ, NPC,
  quest, Worker/D1 hay thuật toán dẫn đường.
- Chỉ thay ba vật dụng dịch vụ và màu sàn trong batch này; không báo đã vẽ lại
  toàn bộ quầy hàng hoặc NPC của chợ.

## Kiểm tra

Build/TypeScript, scoped ESLint, 3 Node, 10 ca Chromium (desktop, touch 375 px):
bấm vào thân từng vật dụng, so vị trí qua bản cũ, nhặt/trả túi giấy và tải lại
trước khi nhận đúng một phần thưởng, mở tương tác với cân khi texture mới lỗi.
Đây là kiểm thử cục bộ với nội dung dự phòng có sẵn; chưa chạy Worker, Safari và
điện thoại thật. Không deploy production.

## Dựng lại các ảnh

Từ thư mục repo, chạy Blender với `tools/visual-lab/authoring/market-cartoon/render.py`,
truyền `--base tools/visual-lab/authoring/render-trial.py --out <thư-mục-render>`
sau dấu `--`. Chạy `pack.py <thư-mục-render> apps/web/public/art/market-cartoon`
với Pillow và đối chiếu origin + height đã lưu trong `market-cartoon.ts`.
