# Workplace · thử kỹ thuật E1, chưa nghiệm thu

Bản thử Phaser dùng cùng phép chiếu với Studio (45° phương vị, 30° cao độ).
Không gian kho vận có cửa kính tương tác ở tầng trệt, bàn nâng hạ và laptop
đặt đúng mặt bàn ở cao độ 1,118 m, ba kệ có hàng đặt đúng tầng, lối đi và ô
bàn giao. Cửa ra trả nhân vật về đúng vỉa hè trước văn phòng. Nhấp cửa sổ
tầng trên không vào được. Bố cục, va chạm và góc máy dùng hệ thống Lab đã
có. Laptop và kiện hàng gắn vào vật chủ bằng chung cơ chế với quán cà phê;
chúng không tạo thêm va chạm hay cản lối đi.

Bốn WebP Blender gốc thêm đúng 35.968 byte; gói Premium tích hợp quán cà phê
và Workplace có 23 mục, tổng 289.182 byte, trong ngân sách 310.000 byte.
[Nguồn và quy trình tái tạo](authoring/workplace-kit/README.md) không cần
MiniMax hoặc dịch vụ ngoài.

| Kiểm thử cục bộ, bản tích hợp Camera và Café | Kết quả |
|---|---|
| Định dạng, TypeScript, Vite build | PASS |
| Node (pack, geometry, camera, chuyển động theo quãng đường) | 17 PASS |
| Chromium: camera, quán cà phê/căn hộ, bước đi 4 hướng, Workplace × 2 viewport | 8 PASS (1,4 phút) |
| Chromium: lặp lại kiểm tra bước đi 4 hướng sau khi ổn định thao tác nhấp | 6 PASS |

Trình duyệt thao tác trực tiếp trên canvas: thử cửa vào, đi theo sàn quanh
bàn và kệ, tiếp cận bàn điều phối, kệ hàng đến và kiện hàng chờ bàn giao,
đổi sáng/tối không đổi vị trí, dùng cửa thật quay ra vỉa hè. Kiểm tra không
phát sinh request ngoài, local/session storage hay đăng ký service worker.
Chạy với Chromium desktop 1024×768 và viewport chạm 375×812 mô phỏng.
Đặt `VISUAL_LAB_EVIDENCE_DIR` khi chạy Playwright để ghi ảnh cảnh thật
`desktop-workplace.png` và `touch-375-workplace.png` ở thư mục đã chọn.

Chưa có NPC làm việc, animation công việc hay cánh cửa mở. Hai kiểu A/C dùng
hình minh họa kỹ thuật trong Workplace, chưa có bộ asset tương đương. Chưa
thử điện thoại thật, chưa host, chưa mở Gate 1. Không đổi game mặc định.
