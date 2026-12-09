# UX09-B17 · Theo dõi dung lượng mã khi mở game

Bài đo tách mã của khung ứng dụng và mã được nạp thêm cho cảnh Phaser
qua Vite manifest. Có thể đối chiếu hai bản build mà không thay đổi
cấu hình triển khai hay cache PWA.

## Chạy lại

Từ thư mục dự án, dùng Node 24 và đúng lockfile:

```sh
npm ci
npm exec -- vite build --manifest
node scripts/measure-startup-assets.mjs dist
node scripts/measure-startup-assets.mjs dist docs/phases/ux09/evidence/startup-asset-baseline.json
```

Lệnh bật manifest chỉ dành cho phép đo local; không phục vụ hoặc triển
khai thư mục build đo này. Khi build sản phẩm, vẫn dùng `npm run build`.

- **Khung ứng dụng:** HTML của ứng dụng, JS/CSS của entry và các import
  tĩnh, không tính trùng file.
- **Cảnh nạp sau:** JS/CSS nạp thêm khi mở module `scene.ts`, bỏ các chunk
  đã tính ở khung và các import động không thuộc graph tĩnh của cảnh.
- **Dung lượng gzip:** nén từng file riêng bằng Node zlib mức 9, không
  phải header hoặc byte truyền thực từ Cloudflare. Không đo ảnh, audio,
  mã tải ở các tính năng khác, thời gian parse, tải mạng hoặc toàn bộ
  cache PWA.
- Khi có mốc tham chiếu, mục `review` bật nếu từng nhóm tăng ít nhất
  10 KiB **hoặc** 10%. Đây là dấu hiệu để kiểm tra thay đổi, không phải
  điều kiện chặn build hay ngưỡng nghiệm thu thiết bị.

## Mốc đo đã xác minh

Bản nguồn #167, `2f27168c4940e45ba4fcf0236e4cf0f1a613412e`, Node
24.22.3, Vite 7.3.8. [Kết quả JSON theo từng tệp](evidence/startup-asset-baseline.json).

| Nhóm                    | Byte chưa nén | Byte gzip |
| ----------------------- | ------------: | --------: |
| Khung ứng dụng          |       598.687 |   180.597 |
| Mã cảnh Phaser nạp thêm |     1.299.737 |   361.988 |

Bản build local tạo manifest thành công. So sánh cùng mốc cho delta 0 ở
cả hai nhóm; toàn bộ 224 unit test đạt (gồm 3 bài mới). Vite vẫn cảnh báo về kích
thước chunk; batch này không thay đổi mã runtime và không tuyên bố cải
thiện tốc độ. Phép thử tải lạnh trên thiết bị và tài nguyên hình/tiếng
không thuộc phạm vi của kết quả này.
