# D04 · Thử thao tác bàn phím trong phòng Workplace

Chọn **B · Tinh tế**, rồi vào **Văn phòng logistics**. Dùng nút **Thử gõ bàn
phím tại bàn điều phối**, hoặc bấm mặt bàn khi nhân vật đã đứng cạnh. Nhân
vật đi vòng theo va chạm có sẵn tới đúng vị trí thao tác, làm bảy tư thế
trong 1,4 giây, rồi đứng yên. Chọn điểm đi mới, dùng phím mũi tên hoặc đổi
phòng thì dừng thao tác. Khi hệ điều hành chọn giảm chuyển động, tác vụ
chỉ hiện một tư thế, không chạy chuỗi hoạt ảnh.

Bàn và laptop không nằm trong ảnh nhân vật. Chúng trùng phép chiếu 45°/30°,
có điểm đặt chân và bàn phím đúng bản thử Blender: bàn cách người thao tác
0,79 m, laptop cách 0,601 m và đặt trên mặt bàn cao 1,118 m. Laptop xoay
180° để màn hình quay vào người thao tác. Chân nhân vật ở một điểm sàn
duy nhất trong cả chuỗi. Vật thể tự che phần thân phù hợp theo độ sâu.

Nguồn gốc: [tư thế làm việc](authoring/work-actions/README.md) ·
[laptop xoay](authoring/work-laptop/README.md). Gói Premium tăng ròng
45.604 byte lên 334.786/350.000 byte; thêm hai texture động/tĩnh cho
nhân vật và một texture laptop quay vào người dùng. Giữ nguyên texture
laptop trước đó cho quầy thanh toán Store. Không gọi MiniMax hoặc runtime AI, không
ghi save, không đăng ký service worker và không request ngoài trong các
kịch bản Playwright.

Bản thử dùng bộ đồ nhân viên màu xanh hiện có, chỉ minh họa thao tác tại
một bàn; không phải NPC có lịch, nhiệm vụ nghề nghiệp hay Life Simulation.
Không có camera mới, không đổi game người chơi đang dùng. Chưa kiểm thử
thiết bị thật hay hiệu năng; đây không phải bằng chứng duyệt đồ họa hoặc
cho phép phát hành.

Đặt `VISUAL_LAB_EVIDENCE_DIR` trước khi chạy `desk-action.spec.ts` để
ghi ảnh Phaser thật `desktop-desk-pose.png` và `touch-375-desk-pose.png`.
Cả hai ảnh dùng chế độ giảm chuyển động để giữ đúng khung tay chạm bàn
phím khi chụp; kiểm thử riêng đã quan sát thứ tự của cả bảy khung.
