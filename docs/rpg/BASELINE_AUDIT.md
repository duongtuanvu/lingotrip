# RPG00 — audit baseline

Snapshot remote đọc trực tiếp: [main 1d69526](https://github.com/duongtuanvu/lingotrip/commit/1d6952687672d1f60d931745f557abd504a48ddd), “Refine immersive learning UI and world controls”. Đối chiếu danh sách file thay đổi qua GitHub và nội dung/source local. Cấu hình production/deploy không được truy cập hoặc đổi. [Run baseline](https://github.com/duongtuanvu/lingotrip/actions/runs/48047331605) dùng đúng SHA này; xem [kết quả và giới hạn](../phases/rpg00/TEST_REPORT.md).

## Kiểm kê có thể lặp lại

Chạy từ root với Node 24:

```js
import { worlds } from "./packages/core/content.ts";
import { routes } from "./packages/language/quests.ts";
import { conversationStops } from "./packages/language/conversation-registry.ts";

const entities = worlds.flatMap((world) => world.entities);
console.table(worlds.map((world) => ({
  map: world.id,
  npc: world.entities.filter((e) => e.kind === "npc").length,
  objects: world.entities.filter((e) => e.kind === "object").length,
  portals: world.entities.filter((e) => e.kind === "portal").length,
})));
console.log(worlds.length, entities.length, conversationStops.length,
  routes.map((route) => [route.id, route.goals.length]));
```

| Series | Maps | NPC | Vật thể kiểu object | Portal có hướng |
| --- | ---: | ---: | ---: | ---: |
| Bắc Kinh | 10 | 12 | 137 | 20 |
| London | 2 | 2 | 4 | 2 |
| Hai bản đồ hướng dẫn | 2 | 2 | 21 | 3 |
| Tổng | 14 | 16 | 162 | 25 |

Tổng mọi entity sau load: 247, gồm cả các loại cảnh trí không đếm như mục học. Chợ Bắc Kinh hiện có 1 NPC, 11 object, 1 portal; chưa đạt chỉ tiêu lát cắt RPG. 10 kịch bản rẽ nhánh trong registry Bắc Kinh. Ba tuyến nhiệm vụ có 4, 3 và 3 mục tiêu. Các con số này là đơn vị định nghĩa trong source, không phải lượng nội dung theo trình độ được công nhận.

## Workspaces và luồng hiện trạng

| Mảng | Bằng chứng source | Hiện trạng và rủi ro |
| --- | --- | --- |
| Workspace | `package.json`, `apps/web`, `apps/worker`, `packages/core`, `packages/language` | Ba manifest workspace; language là thư mục TS dùng chung, chưa là workspace manifest riêng. Node 24, TypeScript, Phaser, React/Vite, Hono/Wrangler. |
| Bản đồ/NPC | `packages/core/{content,world,experiences}.ts`, `content/worlds` | Tiled JSON → `loadWorld`/validate. Solid tiles, collision, route grid nửa ô và cổng đã có. NPC/vật thể duyệt từ danh sách map. Chưa có spawn/despawn động, lịch NPC, quan hệ hay lưu lớp phủ. |
| Phaser | `apps/web/src/{scene,scene-sprites,world-perspective,world-hit}.ts` | Phaser nhập cảnh, vẽ sprite/bóng, hit badge và thân, đường đi, đổi map; phối cảnh và isometric khi thiếu ảnh. Danh sách tương tác/va chạm từ entity tĩnh. Khi thêm động phải cập nhật tất cả biểu diễn và hủy đường cũ; không chỉ đổi sprite. |
| React | `apps/web/src/main.tsx`, `NearbyPanel`, `TripMap`, `ConversationCard`, `ExerciseCard`, `PracticePanel`, `QuestPanel` | HUD, các panel học/chơi, ví, hồ sơ và lựa chọn hành trình. Main mới bỏ joystick ảo; còn tap/click, điều khiển bàn phím, nút Khám phá. Giữ focus, panel và reduced motion; không bật modal liên tiếp từ event. |
| Học liệu | `packages/language/{model,packs,schema,release,legacy,london-content}.ts`, `content/language`, `content/learning` | Nội dung versioned, scope locale, phát hành cùng gói; 500 từ Bắc Kinh và bản London 14 từ/cụm theo kiểm thử. Pack metadata không đồng nghĩa với bài học đã triển khai hoặc tương đương HSK/CEFR. |
| Hội thoại/nhiệm vụ | `conversation-registry.ts`, `conversation.ts`, `quests.ts` | 10 kịch bản Bắc Kinh với nút/điểm kết thúc biên soạn, 3 route cố định, thưởng theo route. Chưa có nhiệm vụ thủ tục/Director/AI; tránh dựng lại những engine này. |
| Luyện/đánh giá | `PracticePanel.tsx`, `practice.ts`, `grade.ts` | Sáu mode: thẻ, đọc, nghe, dịch, xếp câu và tình huống. SRS 1/3/7/14/30 ngày, thử lại 10 phút. Grading chuẩn hóa và so với biến thể locale được phát hành; chưa có mastery đa bằng chứng, đánh giá chương hoặc chấm phát âm. |
| Profile/kho | `profile.ts`, `save.ts`, `experience-save.ts`, `review-save.ts`, `quest-save.ts`, `study.ts` | Profile v1 có vị trí/avatar/cờ trợ năng/visited/interactions và bộ hộ chiếu/túi/tiền, chưa có item instance, stack hay transaction. IndexedDB `lingotrip/progress` và bản sao LocalStorage theo timestamp; các khóa học/SRS tách theo experience, quest hiện Bắc Kinh. Không đổi khóa cũ. |
| Worker/D1 | `apps/worker/src/index.ts`, `wrangler.jsonc`, `migrations/0001–0003` | Health, nội dung theo locale/cảnh, guest session/profile có cờ khóa. D1 `DB`, worker `lingotrip`; sync false, health `ai:false`. Không R2 binding, không AI API trong đường gameplay khảo sát. Không chạy migration remote. |
| PWA/asset | `scripts/build-offline.mjs`, `manifest.webmanifest`, `apps/web/public/art`, `audio` | Service worker cache theo hash; API không cache, học liệu bundle fallback, âm nền nằm ngoài precache. Bộ art gồm SVG thế giới, WebP chibi/diorama và bản đồ London SVG. Giữ cùng style và quyền dùng; đo kích thước khi tăng asset, không hứa offline ở lần truy cập đầu. |
| Test/CI | `tests/*.test.ts`, hai bộ Playwright, `verify.yml` | Node 24, npm ci, lint/format/validate/build, kiểm kê nội dung, Worker/D1 local, Chromium desktop/375×812. Main kiểm thử chưa xanh: 41/42 E2E; Worker E2E skipped ở run này. Lỗi đã được tách sang [PR #37](https://github.com/duongtuanvu/lingotrip/pull/37). |

## Rủi ro chuyển tiếp

1. Map đổi/camera resize/tap vào đồ sát sàn: kiểm tra riêng hit và vị trí đến, không dùng tỉ lệ canvas làm đại diện cho “ô sàn”. Target động bị xóa cần hủy đi, pending talk và dọn hit area.
2. Không giữ sprite/DOM trong snapshot. Bảo toàn sự cô lập Beijing/London, tách scope event theo world/session và chống tạo lại vật/thưởng khi reload.
3. Worker/D1 không được biến thành vòng lặp game; event bus phải bounded, không phát per-frame. Dữ liệu lạ/hỏng cần bỏ qua an toàn và ghi thông tin kiểm tra không chứa dữ liệu riêng.
4. Không suy ra doanh số, thiết bị thật hay tốc độ từ build. Tài liệu P0–P8 là hồ sơ lịch sử, không phải bằng chứng deploy. Giao diện và gameplay trên production: UNVERIFIED cho cuộc audit này.
