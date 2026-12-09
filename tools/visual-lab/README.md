# Phaser Visual Lab · kỹ thuật tác giả

Đây là bước thử kỹ thuật, **không phải** Visual Design Lab đủ điều kiện Gate 1.
Khối mẫu kiểm tra geometry, collision, tìm đường, chân chạm sàn, ánh sáng và
che khuất. Chưa có nhân vật hoặc cảnh art đã duyệt. A/B/C chỉ đổi bảng màu và,
khi có, pack asset; không đổi bố cục, footprint, vị trí hoặc điểm tương tác.

Từ root dự án (Node 24, đã cài dependency theo lockfile):

```sh
npm exec -- vite build --config tools/visual-lab/vite.config.ts
npm exec -- vite preview --config tools/visual-lab/vite.config.ts
npm exec -- tsc -p tools/visual-lab/tsconfig.json
npm exec -- playwright test --config tools/visual-lab/playwright.config.ts
```

Chỉ dùng cổng local 4294. Dừng preview thủ công trước khi chạy Playwright
(Playwright tự mở một server riêng cùng cổng). Không đổi build mặc định, không
chạy Worker/D1, không đăng ký Service Worker, không đọc/ghi save. Khi đưa lên
preview riêng, dùng một origin riêng, không dùng chung origin với PWA
production. Nếu chỉ nhận ZIP bản dựng, giải nén rồi dùng một HTTP server
local, ví dụ `python -m http.server 4294 --bind 127.0.0.1` ngay trong thư mục
giải nén. Không mở `index.html` bằng `file://` vì browser có thể chặn module.

## Gắn pack

Cho từng phong cách (`cozy`, `premium`, `urban`), đặt texture và manifest
vào `tools/visual-lab/packs/<style>/`. Tạo descriptor build-time bằng
`node tools/visual-lab/validate-visual-assets.mjs tools/visual-lab/packs/<style>/manifest.json <limit-bytes>`,
lưu đầu ra tại `<style>/validated.json`, kiểm tra thành công rồi build lại.
Không dùng URL bên ngoài. Descriptor chỉ đưa asset được tham chiếu vào
Phaser loader. Dùng `adult-player` cho actor cùng animation
`walk-ne`, `walk-nw`, `walk-se`, `walk-sw` (tùy pack). Những ID minh họa
còn lại nằm trong cấu hình từng không gian ở `rooms.ts`; thêm bố cục mới với
điểm bắt đầu, footprint, approach và cửa. Geometry là nguồn chính cho va
chạm; không suy kích thước sàn theo ảnh.

Bản thử này không xác minh quyền sử dụng art hay tối ưu FPS thực. Không đưa
binary, preview hoặc test trong thư mục này vào gameplay mặc định.
