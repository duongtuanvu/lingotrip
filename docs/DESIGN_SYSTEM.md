# Hệ thiết kế · Đồ chơi 3D chibi

RPG tiếp tục phong cách chibi hiện đại. Mỗi cơ chế mới cần giữ tương phản, điều khiển chạm và giảm chuyển động; xem [chuẩn nội dung/hình ảnh](rpg/CONTENT_GUIDELINES.md).

- **Phong cách**: đồ chơi 3D chibi. Nền trời có mây, thẻ bo tròn viền trắng, nút có đáy dày và lún xuống khi bấm. Các màu nằm ở `:root` trong `apps/web/src/styles.css`; HUD, Life và quán ăn đều lấy màu từ đó, không đặt bảng màu riêng.
- **Nền**: trời `--bg-page: #cfefff`, thẻ và hộp thoại `--surface: #fffdf8`, nền phụ `--surface-soft: #fff1dc`.
- **Màu chữ & viền**: chữ chính tím mận `--ink: #3d2c5c`, chữ phụ `--ink-muted: #665580`, viền `--border: #f0dcc3`, đáy nút `--lip: #ecd3b3`.
- **Màu nhấn**: vàng nắng `--cta: #ffc93f` cho hành động chính (chữ `--cta-ink`), tím nho `--brand: #6b4bd0` cho mục đang chọn và viền focus, cam `--quest: #c4431d` cho nhiệm vụ. Mỗi công cụ có một màu biểu tượng riêng để trẻ tìm nút mà không cần đọc chữ.
- **HUD trong khung game**: thẻ kem `--hud-bg` viền trắng, chữ `--hud-ink`. Nhãn trong thế giới 3D là bong bóng trắng: tím cho nhân vật, xanh lá cho cổng, cam cho mục tiêu nhiệm vụ.
- **Kích thước & khả năng tiếp cận**: mọi nút chạm tối thiểu `44px × 44px`, viền focus `3px` tương phản cao, chữ số tiến độ dùng `tabular-nums`. Chuyển động (thẻ lật, nhân vật nảy khi đổi đồ) tắt khi người chơi chọn giảm chuyển động.
- **Chữ**: tiêu đề, nút và nhãn dùng Baloo 2 (`--font-toy`), đóng gói trong `apps/web/public/fonts` nên chạy offline. Đoạn văn và chữ Hán dùng font hệ thống.
