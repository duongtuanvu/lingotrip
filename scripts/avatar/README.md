# Nhân vật theo nghề

Chạy từ thư mục gốc với Blender 4.3 và Node 24.

```sh
blender -b -t 4 -P scripts/avatar/model.py
node scripts/avatar/pack.mjs scripts/avatar/studio.glb
```

Tệp GLB trung gian gồm cả nội thất của bản căn hộ. Chỉ đưa `apps/web/public/art/career/avatar.bin` đã nén vào bản phát hành. Model và ảnh chân dung được lưu cùng các tài nguyên ngoại tuyến.

Hồ sơ Life dùng lại look, role, hair và outfit. Mỗi nghề có hai bảng màu theo lựa chọn trang phục. Khi đổi nghề, game gắn lại đồng phục và phụ kiện vào cùng các khớp trong `apps/web/src/avatar/tailor.js`. Chế độ Du lịch dùng áo khoác và ba lô cho hai nhân vật chibi, vẫn cho phép chọn trang phục cổ điển.

Tỷ lệ chibi (đầu to, thân ngắn, mắt lớn) nằm ở `chibi` trong `apps/web/src/avatar/tailor.js` và áp dụng cho studio, thế giới 3D và chân dung. Sau khi đổi model hoặc tỷ lệ, chạy `npm run dev` rồi `node scripts/avatar/portraits.mjs` để dựng lại chân dung.

Three.js dựng nhân vật trên nền trong suốt. Phaser giữ chiều sâu, tọa độ, bóng chân và vùng tương tác của từng bản đồ. Trình duyệt thiếu WebGL 2 dùng bộ dựng hình CPU. Khi không tải hoặc giải nén được model, game giữ ảnh chuyển động dự phòng.

Để kiểm tra, chạy `npm run build` rồi `npm run test:e2e -- career-model f03-life-portal-appearance j10-life-career-switch life-object-card`.

[Xem nhân vật nữ làm việc tại nhà máy khi đến sân bay Bắc Kinh](../../docs/Life-Airport-V8.png). Ảnh được chụp sau khi tải lại hồ sơ trên Chromium.

## Three.js world renderer

The default map renderer loads the full player mesh from `avatar.bin`. Build the companion asset for crowds, upholstery and the tea table from the same Blender master by running the following from the project root after exporting the studio.

```sh
blender -b -t 4 -P scripts/avatar/scenery.py -- public/studio.glb
```

The runtime in `apps/web/src/world3d` builds a separate Three.js scene for each of the 21 destinations. One navigation unit equals 1.56 scene units. Use the same entity IDs and footprints as the gameplay layout when adding fixtures. Camera cutaways and projected interaction points follow the live player. Drag to rotate, pinch or scroll to zoom, and tap a mesh or the ground. Phaser continues to own routes, scene transitions and lessons. The 3D view uses WebGL 2 with a software depth buffer fallback. To compare against the original projection use `?view=classic`.

Characters are listed in `apps/web/src/world3d/npc-look.ts`. Add every new NPC there; `tests/npc-look.test.ts` checks that none is missing and that the model matches its portrait.

Most Playwright specs locate targets with the 2D projection. Their configs save `lingotrip:view:v1` as `classic` to open that view. Specs for the default 3D view use `test.use({ storageState: world3d })` and `tapObject` from `tests/e2e/helpers/world-view.ts`.
