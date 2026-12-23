# Tiến độ chính thức · ACTIVE

## Bản tích hợp học tập · 22/12/2026

- Trang chủ cho chọn ngôn ngữ rồi chọn **Từ vựng** hoặc **Virtual World**. Catalog có 504 từ tiếng Trung, 99 từ tiếng Anh (gồm 14 từ thuộc hai cảnh London) và 85 từ tiếng Hàn. Tiếng Hàn chỉ mở thẻ học; không có thành phố Seoul. Lịch ôn từng ngôn ngữ tách riêng.
- Virtual World mở trực tiếp studio hoặc thế giới đã lưu. Chỉ dẫn ca logistics đầu và bản đồ dùng cùng một điểm đến; hội thoại lễ tân có gợi ý đọc. Ví, lịch, nhiệm vụ và hạng nằm trong HUD. Không có thay đổi nhân vật mới chưa duyệt.
- Có thể chơi khách. Ở chế độ tài khoản, Worker ghi XP cho các sự kiện học đã xác minh; tiền công trong ví không phải XP. Thực hiện ca văn phòng đúng thứ tự nhận 40 XP một lần; chưa mở thưởng 100 XP cho chuỗi khó. Bản lưu khách không tự nhập vào tài khoản.
- Kiểm thử cục bộ: 1.006 unit test; 28 ca chơi/hiển thị game, 14 ca ôn từ và 6 ca chạm đồ vật bằng WebGL2 SwiftShader trên hai kích thước. Trong phép so cùng tuyến, Chromium 1280×720 trên CPU, từ lúc nhấn tới khi gặp Lý Mai giảm từ 23,46 giây còn 2,90 giây; tới bảng hành lý giảm từ 19,79 còn 2,90 giây. Đây là nhịp đi trong một phép đo, không phải FPS trên máy thật.
- Bản ba ngôn ngữ: 20/20 ca từ trang chủ, tài khoản và XP trên D1 tách riêng từng kích thước. Cài sạch qua đường dẫn vào thẳng game từng bỏ lỡ đăng ký offline; sau khi chuyển đăng ký về điểm vào chung, 6/6 ca PWA đạt trên Chromium và WebKit 375 px (cài sạch, cập nhật và giữ ngoại hình đã lưu). Đây là trình duyệt trên Linux, không phải Safari trên iPhone vật lý.
- [Cách chạy lại trên bản build + Worker/D1](virtual-world/LOCAL_LEARNING_ACCEPTANCE.md), [tài khoản](OPTIONAL_ACCOUNTS.md), [XP](virtual-world/RANK_API.md). Đó là bằng chứng kỹ thuật, **không** nghiệm thu J11 trên thiết bị thật, không mở Phase K và không xác nhận đã phát hành.

| Phase         | Trạng thái                      | Bằng chứng / còn lại                                                                                                                                                                                                                                                               |
| ------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00            | MERGED                          | PR #202, a517dc7; master plan, điểm nối và bốn gate.                                                                                                                                                                                                                               |
| A             | Audited checkpoint              | #201 / c5f1510; xem [audit chuyển hướng](BASELINE_AUDIT.md). Không có PR mở lúc kiểm tra.                                                                                                                                                                                          |
| B engineering | Verification executed           | [Hồ sơ RC c5f1510](../tools/visual-lab/review/verified/ENGINEERING_BASELINE.md): Worker Chromium 145 PASS/3 skip. Client tách lượt, giữ nguyên lỗi gốc và ghi chạy lại; không tuyên bố một lượt xanh trọn bộ.                                                                      |
| B production  | UNVERIFIED / BLOCKING_RELEASE   | [Checklist máy thật](phases/ux09/PHYSICAL_DEVICE_ACCEPTANCE.md), chưa nghiệm thu.                                                                                                                                                                                                  |
| C             | SKIPPED                         | Chủ dự án yêu cầu bỏ vì MiniMax cần quyền/key. Không tích hợp, không gọi API và không có chi phí.                                                                                                                                                                                  |
| D             | IN_PROGRESS                     | D00 Art Bible; D01 có [bộ concept A/B/C](art/evidence/d01-lobby/matched-style-comparison.jpg) cùng bố cục. D02/D03/D04 đang làm; D05/D06 đang tích hợp và kiểm chứng ([spec](art/GAME_FIRST_UX.md)), chưa phê duyệt; ảnh concept không thay bằng chứng gameplay.                   |
| E1            | Gate 1 approved (B)             | [Hồ sơ đúng bản #242](../tools/visual-lab/review/gate/GATE_1_REVIEW.md): 6 luồng A/B/C, hai video thật, số đo loopback. Đã duyệt B cho E2 riêng.                                                                                                                                   |
| E2            | Gate 2 APPROVED (nhà hàng v7)   | [Hồ sơ duyệt](phases/e2/CARTOON_REVIEW.md#v7--kết-quả-duyệt); nghiệm thu bản thử riêng, không đồng nghĩa toàn bộ bản thử v7 hoặc production đã phát hành.                                                                                                                          |
| E3            | MERGED · v4 (16 map)            | [PR #266](https://github.com/duongtuanvu/lingotrip/pull/266), `41f1e8a`; giữ Classic và cờ luyện tập riêng. [Hồ sơ v4](ux/PHYSICAL-MAP-PASS-TEST.md) ghi 56 ca Chromium trước merge; 6 ca chợ theo phạm vi bên dưới đã đạt trên build sau merge. Không phải nghiệm thu production. |
| F01           | MERGED                          | [PR #265](https://github.com/duongtuanvu/lingotrip/pull/265): build/TS, ESLint, 4 Node, 14 Chromium desktop/375 đạt trên mã ghép sau E3. Hồ sơ tách riêng, không đổi chuyến đi.                                                                                                    |
| F02-B01       | MERGED                          | [Tóc và trang phục](phases/f02/WARDROBE.md), 8 ảnh xem trước đóng gói offline. Hồ sơ được giữ riêng; không đổi gameplay.                                                                                                                                                           |
| F02-B02       | MERGED                          | [PR #273](https://github.com/duongtuanvu/lingotrip/pull/273), `4375203`. [Đi thử Life](phases/f02/LIFE_WALK.md): bốn điểm bắt đầu, vị trí cách ly, không đổi save hành trình.                                                                                                      |
| F03-B01       | MERGED                          | [Sprite trang phục Life](phases/f03/WEARABLE_SPRITES.md): 8 bộ, 15 Node và Chromium desktop/375 px theo phạm vi. Hành trình cũ và NPC giữ nguyên.                                                                                                                                  |
| F tiếp theo   | MERGED                          | F04–F06 theo checklist Roadmap; #277 hai mẫu Life đã duyệt.                                                                                                                                                                                                                        |
| G             | MERGED CHECKLIST                | G01–G16 đã merge; phạm vi mẫu Bắc Kinh, xem hồ sơ bên dưới; chưa nghiệm thu thế giới sống.                                                                                                                                                                                         |
| H             | ENGINEERING_COMPLETE (Bắc Kinh) | Bảy tuyến H22 đã được kiểm thử liền mạch; không phải nghiệm thu production.                                                                                                                                                                                                        |
| I             | ENGINEERING_COMPLETE            | I01–I12 đã nghiệm thu kỹ thuật trong bản thử; [I01–I12](phases/i/LIVING_WORLD.md). Chưa bật mặc định hay phát hành.                                                                                                                                                                |
| J             | IN_PROGRESS: tổng hợp J11       | J01–J10 đạt kỹ thuật trong bản thử Bắc Kinh. [Hai ca logistics](phases/j11/FRESH_LOGISTICS.md) và [lễ tân qua đêm/offline](phases/j11/FRESH_HOSPITALITY.md) đã chạy từ hồ sơ mới; còn kịch bản qua nhiều tuần.                                                                     |
| K–L           | Future                          | Theo Roadmap; Production PENDING.                                                                                                                                                                                                                                                  |

## Các batch E3 sau v4

| Batch                | Merge vào main                                                        | Kiểm thử local                                                                                                          |
| -------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Đơn táo và hồi quy   | [#267](https://github.com/duongtuanvu/lingotrip/pull/267) · `afc35ff` | Build/TS; 18 Node; 6 ca Chromium và 4 ca bổ sung desktop/375 px (mua nhanh, Service Worker offline).                    |
| Vé tàu Đông Trực Môn | [#270](https://github.com/duongtuanvu/lingotrip/pull/270) · `cc8e478` | Sau khi đưa chợ vào main: build/TS; 6 Node và 8 Chromium desktop/375 px (ga + chợ), đều đạt.                            |
| Nhận phòng khách sạn | [#269](https://github.com/duongtuanvu/lingotrip/pull/269) · `c422bc1` | Trên PR: 6/6 ca hồi quy E3/UX06 khi chạy tuần tự. Trên bản ghép cuối: build/TS, 8 Node, 10 Chromium desktop/375 px đạt. |

Kiểm thử trình duyệt trên môi trường giả lập với dữ liệu local; không thay hoặc xác nhận GitHub CI, không kiểm thử điện thoại thật. Không deploy thủ công. Bản web đã được xác minh nạp gói đơn táo sau #267, không tự suy diễn bản web đã cập nhật các PR tiếp theo.

## Bật Cartoon mặc định

Theo yêu cầu mới của chủ dự án, URL gốc chọn đồ họa Cartoon và thao tác E3 đã duyệt, gồm ghế và gọi món nhà hàng, đơn táo, vé mẫu và nhận phòng. Đây là đổi mặc định hiển thị, không đổi save, Worker/D1 hoặc cấu hình triển khai. Link Cartoon cũ vẫn tương thích; `?visual-style=classic` chuyển về Classic và `?map-actions=off` giữ đồ họa nhưng tắt các thao tác E3 từng opt-in. Các URL legacy theo từng map vẫn được giữ.

Build/TypeScript, 88 Node theo phạm vi, Playwright Chromium desktop và 375 px: xem [hồ sơ xác minh](ux/CARTOON-DEFAULT-TEST.md). Thiết bị thật và release checklist vẫn theo luồng riêng.

## Xác minh sau merge v4

Build từ main `41f1e8ab42e88dde95a60fac13293cd466f8cbd6`: **6/6 Chromium** (mỗi luồng một ca desktop và một ca 375 px giả lập).

1. Mua hàng thật: ghi đúng tiền, tồn kho và nhiệm vụ; túi đồ đọc lại đúng sau tải lại.
2. Bài cân đã sửa: nhận đúng 500 g, không trừ tiền.
3. Giao gói hàng: kiểm hai nhãn trước khi giao, không ghi giao dịch mua.

Đây là các luồng chợ trên mã đã merge, không phải bộ hồi quy chạy lại trên 16 bản đồ, không phải đơn táo batch mới và không xác nhận GitHub Actions, deploy hay thiết bị thật.

[Xem hồ sơ UX](ux/PROGRESS.md) · [RPG](rpg/PROGRESS.md) · [Language](language/PROGRESS.md) · [Tiến độ trước chuyển hướng](../PROGRESS.md).

> Các mục dưới đây là nhật ký của những lần kiểm tra trước. Dùng bảng trên và [NEXT_ACTION.md](NEXT_ACTION.md) để xác định trạng thái hiện tại.

- Mốc E2 nhà hàng v7 trước khi áp dụng v4: bản thử riêng `5165739ec01c40da9b4a2b299aa0d96d510dee01`, ghi nhận trên nhánh `docs/e2-v7-acceptance-e3-readiness` từ main `071950ff4b7ce40cf44bd2c23e22b28aa78704a2` (#247). Build/typecheck, 22 Node và Chromium desktop/375 px đã đạt trong phạm vi bản thử. Không dùng mốc này để xác nhận trạng thái main hiện tại.

- D03 apartment authoring: [Phaser local evidence](../tools/visual-lab/TEST_EVIDENCE.md), 7 asset-pack tests and 2 Chromium desktop/375px; isolated from normal game. No actual phone or E1 acceptance.

- D04 [distance-driven walk sample](../tools/visual-lab/authoring/distance-walk/README.md): original six-frame Blender output, four geometry unit tests PASS. Browser planted-foot behavior and additional directions remain unverified; current player animation unchanged.

- D02 [Character Studio separate preview page](../tools/visual-lab/STUDIO_EVIDENCE.md): three adult character assets, opt-in motion, keyboard/touch and reduced motion; 6 local Chromium cases PASS, no production changes.

- D03 [Modern Street technical trial](../tools/visual-lab/TEST_EVIDENCE.md): café frontage, real crossing, lobby entry and exit; combined eight local Chromium cases PASS. No finished store interior or E1 signoff.

- D04 [four-direction sample in the Lab](../tools/visual-lab/TEST_EVIDENCE.md): 11 scoped Node and 4 actual Chromium cases PASS; frame clock uses movement, four real Blender headings. Visual foot sliding, other animation states and device performance remain separate checks.

- D02 [wardrobe and hair combinations](../tools/visual-lab/authoring/studio-wardrobe/README.md): four original assets for one adult identity; eight Studio Chromium tests PASS on desktop and 375px. Other identities, expressions and views are not complete.

- D03 [café interior](../tools/visual-lab/TEST_EVIDENCE.md): mounted espresso, portal and exact sidewalk return; combined 13 Node / 12 Chromium passed. No E1 gate or release.

- D02 [authored expressions and two angles](../tools/visual-lab/authoring/studio-faces/README.md): one supported wardrobe, ten Chromium Studio cases PASS. No release or Gate.

- E1 technical Lighting & Camera: isolated zoom/follow with reduced-motion support, two Node + two Chromium scoped passed. Host-ready and Gate 1 not established.

- D05/D06 — phạm vi được chủ dự án bổ sung: thiết kế game-first shell và immersive interaction trong Lab, chưa triển khai hoặc kiểm thử. Không làm lại D02–D04; không thay mặc định; Gate 1 duyệt art và UI/UX.

- E1 [isolated logistics Workplace](../tools/visual-lab/WORKPLACE_EVIDENCE.md): 17 Node and 8 latest Chromium scoped cases passed, repeat 6 directional cases. NPC demo/approval remain open.

- E1 technical [live A/B/C art comparison](../tools/visual-lab/authoring/style-packs/README.md): same geometry and camera, distinct original mapped assets; 17 Node and 8 Chromium scoped pass. Some props shared, Gate 1 pending.

- E1 [separate Store](../tools/visual-lab/TEST_EVIDENCE.md): real storefront and cashier/shelves, Café/Workplace still separate; latest A/B/C scope real four Chromium cases pass. No commerce or gate approval.

- Visual Lab fixes latest room/style while a previous room is loading. 2 exact Chromium delayed-texture cases pass. Separate engineering RC c5f1510: initial client interrupted at started case 307 (retain existing failing apple case), resumed only remaining 218 with per-test ledger; no full rerun or pass claimed.

- D04 [thao tác bàn phím trong Lab](../tools/visual-lab/DESK_ACTION_EVIDENCE.md): bảy tư thế tại điểm đứng thật, hỗ trợ giảm chuyển động. Typecheck/build và 6 Chromium desktop/375px gồm kiểm tra hồi quy cửa hàng đã qua. Không phải NPC có lịch hoặc runtime nghề nghiệp.

- D04 [cửa gỗ có bản lề](../tools/visual-lab/DOOR_EVIDENCE.md): sáu tư thế và giữ điểm xuất hiện ngoài phố; 8 Chromium kết hợp bàn và cửa, typecheck/build đạt. Không thay mặc định.

- D05 [HUD game-first trong Lab](../tools/visual-lab/HUD_EVIDENCE.md): Canvas chính, menu Cài đặt/Quanh đây/Studio; chặn thao tác UI làm nhân vật đi nhầm. 6 viewport HUD, 12 ca kết hợp desktop/375px, typecheck/build đạt trên bản kết hợp bàn/cửa. Chưa nghiệm thu Gate 1.

- D05 [sơ đồ theo hình học thật](../tools/visual-lab/MINIMAP_EVIDENCE.md): ba ca mô hình, hai Chromium theo chân nhân vật qua cửa, sáu viewport HUD và hai ca đổi phòng/màu đang tải đã qua. Không thay trạng thái sản phẩm.

- D06 [học tại chỗ và NPC riêng](../tools/visual-lab/CONTEXT_DOCK.md): ghế sofa/quầy café/nhân viên điều phối; câu tiếng Trung, pinyin, tiếng Việt, phản hồi và audio phát theo yêu cầu có nguồn. 9 Chromium desktop/375/320 và 4 ca liên kết sơ đồ/nạp phòng, typecheck/build đạt; không ghi tiến độ thật.

- D06 [diện mạo riêng cho NPC điều phối](../tools/visual-lab/authoring/attendant/README.md): hướng 45°/30°, hai chân giữ tiếp xúc sàn. Không thay vị trí hoặc sprite gõ phím. 3 ca Chromium NPC desktop/375/320, typecheck/build và ngân sách texture đạt.

- E1 [công cụ bàn giao và đo sơ bộ](../tools/visual-lab/review/README.md): 4 kiểm thử gói ZIP, quay luồng thật, 30 lượt đo chuyển động; không gửi hoặc phê duyệt Gate 1 từ bản địa phương. Chromium client bù của RC kỹ thuật đã ra 213 đạt/3 bỏ qua như dự kiến/2 lỗi gốc; hai ca lỗi cửa sổ trình duyệt không tái hiện trong 6 lượt chạy lại, không sửa expected và không tính lượt gốc là đạt. Worker-backed 148 ca đang chạy riêng.

- D06 [bố cục hội thoại mobile](../tools/visual-lab/MOBILE_DIALOGUE_EVIDENCE.md): camera Phaser giữ hai nhân vật trong khung thật tại 320/375px, không thay zoom/vị trí. 3 Node và 3 Chromium trên bản ghép sprite riêng, typecheck/build đạt. Hồi quy riêng đã qua ở nhánh chuẩn bị; máy thật chưa test.

- D04 [ngồi/đứng có xoay và lùi tới ghế](../tools/visual-lab/authoring/sofa/RUNTIME-HANDOFF.md): 6 ca Chromium tích hợp trên desktop/375px và build/typecheck, giữ vị trí đi bộ hợp lệ; pack 114.462 byte tải theo cờ thử nghiệm. Lab riêng mở tại #226; game chính và phạm vi duyệt chưa đổi.

- D02 [Studio có trang phục công sở cho cùng nhân vật nam](../tools/visual-lab/authoring/studio-male-wardrobe/README.md): bộ mới nguyên gốc, giữ bản đi bộ chỉ cho trang phục thường; 12 Chromium desktop/375px, 25 Node và kiểm tra build/type trong staging. Ma trận nhân vật nữ giữ nguyên.

- D03 [khu phòng ngủ/bếp/phòng tắm](../tools/visual-lab/ANNEX_EVIDENCE.md): 3 Chromium tích hợp desktop/375/320 đi từ cửa, đến từng vật dụng rồi về đúng điểm; 5 Node hình học/sơ đồ, build/typecheck đạt. Chưa mô phỏng sử dụng bếp/vòi/buồng tắm. WebKit Linux trên bản riêng #226: 4/4 luồng căn hộ và hội thoại desktop/375 mô phỏng, không phải Safari máy thật.

- E1 #229: bản thử chỉ chủ dự án đã được cập nhật; hai clip Chromium desktop/375, 22 ảnh và [36 mẫu rAF địa phương](../tools/visual-lab/review/verified/BASELINE_229.md). Không có kết luận FPS thiết bị thật.

- D03 [ga metro thử độc lập](../tools/visual-lab/METRO_EVIDENCE.md): 2 Node, 3 Chromium desktop/375/320, typecheck/build. Đi tới máy vé, vòng cổng đóng, không bước xuống ray; không bán vé/đón tàu. Bản #229 trước đó đã qua thêm 6 WebKit Linux Annex/sofa desktop và 375px mô phỏng; đây không phải Safari trên máy thật.

- E1 [NPC đi bộ trên phố](../tools/visual-lab/STREET_STROLLER_EVIDENCE.md): mẫu nữ nguyên gốc, hai góc thật, nhường người chơi và giảm chuyển động. 5 Node và 6 Chromium trên bản ghép ga; staging 14 ca scoped. Không thêm lịch NPC hoặc giao thông.

- E1 kiểm tra bàn phím và kích thước hẹp phát hiện viền focus khung sáng 1,27:1; đã sửa thành 7,58:1, không đổi viền HUD tối. 3 Chromium desktop/320/375 giả lập đạt, không suy ra VoiceOver hay nghiệm thu truy cập đầy đủ.

- D04 [nhấc và mang kiện hàng, rồi đặt xuống](../tools/visual-lab/authoring/parcel/RUNTIME-HANDOFF.md), opt-in riêng. 6 Chromium desktop/375 cho luồng và đổi màu, thêm 10 ca tích hợp trước chặn vòng đời. Giữ đường đi và tái kiểm tra bàn/NPC. Không phải inventory/Life runtime hoặc chứng nhận máy thật.

- D02 [đồng phục phục vụ quán và tóc búi thấp](../tools/visual-lab/authoring/studio-hospitality/README.md): góc Studio tĩnh, giữ các lựa chọn đã có; 14 Chromium scoped trước ghép, thêm 2 scoped trên bản ghép desktop/375. Không giả định bộ này đã có chuyển động trong game.

- D03 [công viên thử riêng](../tools/visual-lab/PARK_EVIDENCE.md): 1 ca Node hình học, 3 Chromium desktop/375/320 và kiểm tra gói ảnh, build/typecheck. Đã sửa ghế bị tán cây che điểm bấm; kiểm tra lại cả khuất phía sau và hiện phía trước cây. Không thay game chính.

- D04 [động tác xem điện thoại](../tools/visual-lab/authoring/phone/RUNTIME-HANDOFF.md): 4 Chromium desktop/375 trên bản ghép công viên, build/typecheck và Node scoped; 12 ca desk/parcel/NPC ở staging. Ba lớp ảnh, cơ chế giảm chuyển động tĩnh; không có dữ liệu, API hay tính năng liên lạc.

- E1 menu **Mẫu thử** mở đúng năm mẫu thực và cảnh mặc định: 6 Chromium đường dẫn thật + 6 phạm vi HUD, gồm 320/375 giả lập, menu cuộn hẹp và khôi phục focus. Không thay các liên kết cũ hoặc mở Gate 1.

- D03 [nhà hàng thử riêng](../tools/visual-lab/RESTAURANT_EVIDENCE.md): 3 Chromium trên bản ghép menu desktop/375/320 và 2 Node; build/typecheck, giữ tầm nhìn nhân vật ở bàn và quầy. WebKit #237 riêng: 5 ca qua, 1 trang tự đóng trước tương tác và cùng ca đó chạy lại 3/3 đạt; giữ kết quả gốc, chưa thử iPhone thật.

- D04 [đi bộ/chạy trên cùng lối đi](../tools/visual-lab/authoring/run/RUNTIME-HANDOFF.md): 10 tư thế chạy riêng, hướng SW, có dừng tại điểm hiện tại và giảm chuyển động. Staging 6 Chromium; bản ghép có 1 lượt mất trang khi build trùng và thử lại đúng ca 2/2 đạt, giữ lỗi gốc. 6 Chromium menu trên bản ghép mở 7 mẫu thật + mặc định. Không mở chạy tổng quát.

- D04 [cử chỉ hội thoại trên NPC thật](../tools/visual-lab/authoring/attendant-talk/RUNTIME-HANDOFF.md): 5 tư thế trên cùng sprite, không tự đồng bộ khẩu hình và không đọc dữ liệu; 4 ca riêng, 3 hội thoại gốc, 6 Chromium menu trên bản ghép; 375/320 đều là mô phỏng.

- D06 [Học sâu tại quầy café](../tools/visual-lab/DEEP_LESSON_EVIDENCE.md): bài học/đáp án rõ nghĩa, không lưu điểm, trở về quầy và giữ focus/vị trí. 4 Chromium trên bản ghép talk + deep desktop/375, 8 scoped và 42 Node ở staging, không tuyên bố máy thật.

- Bản E1 review #242 độc lập; hồ sơ khép các mẫu Talk và Học sâu. Chờ quyết định, chưa mở E2/E3 hoặc phát hành.

### Nghiệm thu Phase F

- F03: đã xác nhận web phục vụ gói `index-SnK6znDE.js`, khớp [#274](https://github.com/duongtuanvu/lingotrip/pull/274), `fc3b3b1`.
- F04 (đổi góc xem): đã đưa góc xem vào phần tạo nhân vật cùng đợt F06; [#275](https://github.com/duongtuanvu/lingotrip/pull/275) là nhánh cũ, không merge riêng.
- F05: ba ca Service Worker trên Chromium 375 px và ba ca trên WebKit Linux 375 px đạt, gồm mở lại Life ở London với trang phục đã lưu sau khi ngắt origin trên WebKit. Không thay đổi logic runtime. [Bằng chứng và giới hạn](phases/f05/OFFLINE_ACCEPTANCE.md).

- F06: chủ dự án duyệt hai mẫu đi bộ từ clip thực tế. [Phạm vi và bằng chứng](phases/f06/CHARACTER_WALK.md). Giữ nguyên phần du lịch và sáu atlas còn lại.

### Phase G

- G01: bộ tính phút, giờ, thứ, ngày và tuần có kiểm tra tràn số và phiên bản lưu. Chưa có thay đổi giao diện hay dữ liệu người dùng.
- G02: lưu đồng hồ theo điểm đến, khóa khi ghi và từ chối bản cũ, lỗi hoặc bị tab khác thay đổi. Giao diện chưa gọi bộ lưu ở batch này.
- G03: màn Đi thử Life có đồng hồ 08:00 ban đầu và nút Chờ 15 phút; qua ngày/tuần theo thao tác, tách theo điểm đến, giữ nguyên Travel.
- G04: có lịch theo cả ba vai trò trong Đi thử Life. Không tự đi làm, thay đổi giờ hay phát lương.
- G05: hỗ trợ ghi lương/chi theo mã phát sinh trên bộ tính ví Bắc Kinh; chưa nối vào gameplay và không đổi ví Travel.
- G06: ví Life Bắc Kinh có nơi lưu riêng, từ chối giao dịch lỗi/lặp và giữ nguyên ví Travel. Chưa có UI hay giao dịch tự động.
- G07: có giao diện ví Life ở Bắc Kinh; chỉ tạo ví khi người chơi yêu cầu, không tự phát tiền.
- G08: người chơi Life làm dịch vụ thực hành nhận phòng với Vương Lệ trong ca, rồi chủ động nhận 8 CNY mô phỏng. Câu trả lời sai hoặc tải lại không tự cấp tiền.
- G09: ở cửa hàng tiện lợi Bắc Kinh, chọn một chai nước và thanh toán 3 CNY mô phỏng; trừ tiền và thêm nước cùng giao dịch Life.
- G10: đặt một đêm giá 5 CNY mô phỏng, lượt ở hết hạn ngày hôm sau. Nghỉ tại giường đưa đồng hồ tới 08:00, không trừ phí lần hai.
- G11: Vương Lệ ghi nhớ buổi thực hành sau khi người chơi nhận tiền công, giữ qua tải lại và không thưởng lại khi chào.
- G12: từ ngày trong game sau buổi thực hành đã nhận công, Bảng hỗ trợ trong phòng có lời nhắn từ Vương Lệ; xác nhận một lần, không thưởng hoặc chạm dữ liệu Travel. [Kiểm chứng lại ở J07-B01](phases/j07/LIFE_PHONE.md#hộp-thư-dùng-lại-lời-nhắn-g12).
- G13: kiểm thử tích hợp từ ví 0 CNY, nhận công 8 CNY, trả 5 CNY, đi vào/ra phòng, qua ngày và đọc lời nhắn. [Bằng chứng](phases/g13/BEIJING_LIFE_LOOP.md).
- G14: thêm lựa chọn 7 đêm tại khách sạn Bắc Kinh trong Life, giá 28 CNY mô phỏng, chỉ trả khi xác nhận. [Chi tiết](phases/g14/WEEKLY_STAY.md).
- G15: căn hộ mẫu Đông Thành chỉ dành cho Life Bắc Kinh, có lối vào/ra, nội thất có va chạm và lưu vị trí. Chưa thu tiền thăm hoặc cho thuê. [Chi tiết](phases/g15/DONGCHENG_APARTMENT.md).
- G16: người chơi xem và xác nhận thuê 14 đêm ở Đông Thành bằng ví Life; nghỉ tại giường khi còn hạn, không trừ lần hai. [Chi tiết](phases/g16/APARTMENT_LEASE.md).

### Phase H

- H01: ca logistics với Tôn Mỹ và Bàn đóng gói tại chợ Bắc Kinh; chọn nhãn tiếng Trung, cho phép thử lại và bàn giao đúng người. [Chi tiết](phases/h01/MARKET_LOGISTICS.md).
- H02: gói có nhãn 盐 xuất hiện trên nhân vật sau khi dán đúng nhãn, giữ qua tải lại và gỡ sau bàn giao hoặc hết ca. [Chi tiết](phases/h02/CARRY_MARKET_PARCEL.md).
- H03: ca đường trắng có nhãn 白糖 và bước cân 500 g ở Cân của chợ trước khi bàn giao; không đổi các đơn muối đã bắt đầu. [Chi tiết](phases/h03/SUGAR_WEIGHT_ORDER.md).
- H04: ca logistics mới được nhận **6 CNY mô phỏng** qua Tôn Mỹ sau khi bàn giao; lưu chờ qua ngày, không trả hồi tố/trùng. [Chi tiết và kiểm thử](phases/h04/LOGISTICS_WAGES.md).

- H05: hành trình nghề logistics mở nhiệm vụ đối chiếu tên hàng và khối lượng sau một ca đã trả công; cân và Tôn Mỹ là hai điểm tương tác thật, có giải thích đáp án sai và giữ tiến độ sau tải lại. [Chi tiết và kiểm thử](phases/h05/ORDER_CHECK_CAREER.md).

- H08: gặp Tôn Mỹ nhận phiếu sai khối lượng; giữ túi đường thiếu cân, yêu cầu sửa phiếu, kiểm tra lại ở cân và báo duyệt. 10 Node và 2 Chromium desktop/375 px đạt trong lần chạy độc lập. [Bằng chứng](phases/h08/DISPATCH_EXCEPTION.md).
- H06: mở ca làm lễ tân cho hồ sơ dịch vụ đã thực hành với Vương Lệ. Làm rõ ý khách rồi yêu cầu trả thẻ; thử sai có giải thích, giữ dữ liệu phòng và ví. [Bằng chứng](phases/h06/HOTEL_CHECKOUT_WORK.md).
- H07: thêm nhân viên cửa hàng tiện lợi ở Bắc Kinh; gặp Kiều Tân, đọc yêu cầu, chuẩn bị đúng loại và số chai, giao ở quầy. Không đổi ví và thao tác mua nước cá nhân. [Bằng chứng](phases/h07/RETAIL_CAREER.md).

- Kiểm tra ghép H06/H07/H08: build/type/schema và 61 Node test trong nhóm Life/Phase H đạt. Kiểm thử trình duyệt theo từng nhánh được ghi ở hồ sơ mỗi batch.
- H09: thêm nghề nhân viên nhà hàng Bắc Kinh. Nhận phiếu từ Cao Giai, đối chiếu món/số bát/ghi chú gia vị, tải lại và bàn giao cho bếp; không thanh toán hoặc thay đổi Travel. [Bằng chứng](phases/h09/RESTAURANT_WORK.md).

- H10: khách đổi món sau khi nhân viên đã ghi phiếu; so sánh hai yêu cầu, giải thích lựa chọn sai, giữ bản sửa sau tải lại và bàn giao một lần. [Bằng chứng](phases/h10/RESTAURANT_AMENDMENT.md).

- H11: ca bán lẻ kiểm tra kệ hết sữa, hỏi khách bằng tiếng Trung trước khi thay bằng hai chai nước, bàn giao đúng một lần. [Bằng chứng](phases/h11/RETAIL_SUBSTITUTE.md).

- H12: Vương Lệ giao yêu cầu trả phòng muộn, tra bảng giờ và tư vấn trả phòng chậm nhất 14:00 kèm phương án gửi hành lý. [Bằng chứng](phases/h12/HOTEL_LATE_CHECKOUT.md).

- H13: tuyến định hướng tân sinh viên tại Sân ga mùa hạ, không ghi đè vị trí sinh hoạt trước đó. [Bằng chứng](phases/h13/STUDENT_ORIENTATION.md).

- H17: nhật ký nghề Life hiển thị trạng thái hoạt động đúng vai trò, kể cả ngoài ca; đọc dữ liệu thực, không tự sinh thành tích. [Bằng chứng](phases/h17/CAREER_JOURNAL.md).

- H16: đối chiếu người nhận, trạm, tầng và quầy trên nhãn tiếng Trung; chỉ đặt gói khi tới xe, quay lại báo xác nhận với Tôn Mỹ. [Bằng chứng](phases/h16/DISPATCH_DESTINATION.md).

- H14-B01: mở không gian văn phòng Đông Thành riêng trong Life; có bàn ghế, đồng nghiệp, bảng lịch và cửa hai chiều. Phần không gian được nghiệm thu riêng. [Bằng chứng](phases/h14/OFFICE_SPATIAL.md).

## Độ nét Canvas và chữ trên toàn bộ map

Một renderer áp dụng cho 16 khu vực Travel và 1 căn hộ Life. Canvas và chữ Phaser vẽ ở 3× khi màn hình và ngân sách pixel cho phép; tự lùi 2×/1×, không đổi tọa độ chạm hoặc save. Chromium 19/19 (đủ map và resize) cộng 2/2 hồi quy London; WebKit Linux 7/7 ca độ nét và một ca chuyển khu London. Lỗi nội bộ khi giả lập offline bằng WebKit tái hiện cả trên H09 gốc. Xem [ma trận kiểm thử](phases/visual-clarity/ALL_MAP_DENSITY.md). Canvas không chặn các batch Phase H.

## Âm lượng học nghe

Đã remaster 26 bản thu từ vựng tiếng Trung trong app và xác minh độ to tăng, không vỡ đỉnh sau khi giải mã. Giọng trình duyệt và âm nền không đổi. [Số đo và kiểm thử](phases/listening-volume/README.md).

## Tỷ lệ nhân vật chính

Giảm chibi mặc định gần 7% và hai bộ HD gần 9% để cân với NPC; không đổi vùng tương tác, vật thể hay camera. [Điều chỉnh và kiểm thử](phases/visual-clarity/PLAYER_SCALE.md).

## Ca văn phòng ở Đông Thành

H14-B02 mở nghề văn phòng: Lý Mai giao yêu cầu dời lịch, người chơi so sánh lịch phòng và báo lựa chọn bằng tiếng Trung. [Bằng chứng](phases/h14/OFFICE_SHIFT.md).

## Ca kiểm tra nhãn nhà máy

H15 mở nghề nhà máy ở Bắc Kinh. Người chơi gặp quản ca Lâm, đọc nhãn trên bốn thùng giấy rồi báo kết quả bằng tiếng Trung; có cửa hai chiều từ Đông Thành và lưu giữa các bước. [Bằng chứng](phases/h15/FACTORY_QUALITY.md).

## Mở rộng phạm vi I/J theo quyết định chủ dự án

Tại mốc lập kế hoạch H17-B02, I01–I12 và J01–J11 chưa triển khai hoặc kiểm thử (ghi chú lịch sử, xem bảng trên cho trạng thái hiện hành). I12/J11 yêu cầu vòng sống tích hợp, công việc thực, NPC tự hoạt động và hội thoại, hoạt động ngoài giờ, sự kiện và save; không đổi trạng thái nghiệm thu H hoặc Production. Xem [I](phases/i/LIVING_WORLD.md), [J](phases/j/LIFE_JOURNEY.md).

## Nhật ký văn phòng và nhà máy

H17-B02 bổ sung bước tiếp theo và kết quả từ bản lưu thật của H14-B02/H15, cập nhật ngay khi hoàn thành. Xem [bằng chứng](phases/h17/OFFICE_FACTORY_JOURNAL.md) và [phần còn thiếu của bảy tuyến](phases/h/CAREER_COVERAGE.md). Tại mốc H17-B02, Phase H chưa nghiệm thu.

## Nhiệm vụ đổi phòng học

H18 dùng cùng chị Lan và biển thông báo của H13. Người học phân biệt nhóm và phòng cũ/mới, báo đúng bằng tiếng Trung, có thử lại và bản lưu riêng. [Phạm vi và kiểm thử](phases/h18/STUDENT_CLASSROOM.md).

## Xử lý trùng lịch phòng họp

H20 mở sau H14, cho phép đổi phòng hoặc đổi giờ với hai kết quả riêng. Phải báo đúng lựa chọn bằng tiếng Trung mới ghi hoàn thành. [Phạm vi và kiểm thử](phases/h20/OFFICE_CONFLICT.md).

## Tạm giữ thùng có nhãn sai

H19 mở sau H15 trong cùng ca: chọn đúng thùng từ bàn, mang đến pallet và báo quản ca. Lưu được một thùng khi đang mang hoặc đã đặt, không nhân đôi. [Bằng chứng](phases/h19/FACTORY_QUARANTINE.md).

## Nhật ký đối chiếu địa chỉ logistics

H17-B03 phản ánh bước đang làm của H16 ngay sau thao tác và sau tải lại; gói đang chờ bàn giao không được ghi là đã giao. [Phạm vi và kiểm thử](phases/h17/DISPATCH_JOURNAL.md).

## Khách từ chối đổi đồ uống

H21 bổ sung vị khách mới sau H11. Người chơi học cách xác nhận không mua bằng tiếng Trung, không thu tiền hoặc đóng hàng khi khách từ chối. [Phạm vi và kiểm thử](phases/h21/RETAIL_REFUSAL.md).

## Kiểm thử liền mạch Phase H, nhóm 1

H22-B01 kiểm thử sinh viên H13→H18, văn phòng H14→H20 và nhà máy H15→H19 không dựng kết quả nhiệm vụ. [Phạm vi, dữ liệu ban đầu và bằng chứng](phases/h22/CAREER_WALKTHROUGHS.md). Các tuyến logistics, khách sạn, bán lẻ và nhà hàng còn cần lượt tích hợp; chưa mở I01.

## Kiểm thử liền mạch Phase H, khách sạn

H22-B02 xác minh ca nhận công, trả phòng, rồi tư vấn trả phòng muộn mà không dựng sẵn tiền công hay kết quả nhiệm vụ. Hai ca Chromium đạt trên desktop và 375 px giả lập. [Bằng chứng](phases/h22/CAREER_WALKTHROUGHS.md#h22-b02--khách-sạn).

## Nghiệm thu kỹ thuật Phase H

H22-B03 bổ sung ba tuyến còn lại: logistics, bán lẻ, nhà hàng. Tổng cộng bảy tuyến có lượt chơi thật nối liền nhiệm vụ ở Bắc Kinh; mỗi tuyến chạy desktop và 375 px giả lập, không dựng sẵn kết quả. Đủ mở I01 theo [bằng chứng](phases/h22/CAREER_WALKTHROUGHS.md). Không nghiệm thu production hoặc thiết bị thật.

## I01-B01: Chính sách đồng hồ Life

Bộ tính phút chơi chủ động và buổi trong ngày đã có test độc lập. Không thay đổi bản lưu, chưa nối runtime. [Phạm vi](phases/i01/CLOCK_POLICY.md).

## I01-B02: Đồng hồ khi chơi trong bản thử

Chạy/tạm dừng/chỉnh tốc độ, chỉ cộng khi tab hoạt động, giữ cơ chế khóa và bản lưu v1. [Chi tiết](phases/i01/LIVE_CLOCK_PREVIEW.md). Chưa bật theo mặc định.

## I01-B03: Ánh sáng ngày–đêm

Life Bắc Kinh trong bản thử lấy pha ánh sáng từ đồng hồ v1; kiểm ảnh canvas thật và thao tác trong cảnh. [Bằng chứng](phases/i01/LIFE_AMBIENT_LIGHT.md).

## I01-B04: Bảo vệ mốc ca

Bản thử dừng trước lúc tan ca và cần xác nhận nếu chờ sẽ kết thúc hoặc bỏ qua ca. [Bằng chứng](phases/i01/SHIFT_BOUNDARY.md). Giữ cách chờ của bản mặc định.

## I01-B05: Nghiệm thu bản thử Life Bắc Kinh

Kiểm thử Web Locks thật giữa hai tab và tải lại khi mất mạng qua Service Worker. I01 đủ điều kiện kỹ thuật để mở I02; không đổi hành vi mặc định. [Bằng chứng](phases/i01/PREVIEW_ACCEPTANCE.md).

## I02-B01: Lịch mô phỏng cho Lý Mai và Lâm

Hai NPC lấy trạng thái và ca kế tiếp từ đồng hồ/lịch Life đang có. Chưa đổi UI hoặc vị trí. [Phạm vi](phases/i02/NPC_SCHEDULES.md).

## I02-B02: Hai lịch NPC xuất hiện trong bản thử

Văn phòng và phòng kiểm tra nhãn hiển thị việc đang làm, nghỉ trưa và ca kế tiếp. I02 đạt phạm vi thử nghiệm hai NPC; không coi là đã cho NPC di chuyển. [Bằng chứng](phases/i02/NPC_SCHEDULE_PREVIEW.md).

## I03-B01: Bộ đường đi dùng chung

Tách lõi đường đi, giữ hành vi RPG06 chợ Travel; bộ đi một chiều có dừng khi bị chắn. [Phạm vi](phases/i03/NPC_PATH_CORE.md).

## I03-B02: Lâm đi tới vị trí nghỉ

NPC hiện có đi theo đường thật trong phòng kiểm tra; kiểm thử chạm đúng dấu hội thoại ở chỗ mới và tải lại. [Bằng chứng](phases/i03/FACTORY_NPC_WALK.md). Chưa triển khai đi giữa bản đồ.

## I03-B03: Kiểm thử qua cửa nhà máy

Người chơi ra/vào qua cửa thật. Lâm không xuất hiện ngoài phố và khi vào lại thì đúng vị trí theo giờ. [Bằng chứng](phases/i03/FACTORY_DOOR_CONTINUITY.md). Chưa cho NPC tự đi giữa bản đồ.

## I03-B04: Quy tắc chuyển vùng

Chỉ đổi vùng sau khi NPC đang được quan sát đã tới đúng cửa, dùng giờ Life hiện tại. [Chi tiết](phases/i03/FACTORY_NPC_HANDOFF_RULE.md). Chưa ghép cảnh.

## I03-B05: Lâm đi tới cửa thật từ cả hai phía

Phaser di chuyển đúng một Lâm từ phòng kiểm tra ra Đông Thành và ngược lại theo lịch. 8 Node và 10 Chromium desktop/375px mô phỏng qua; cửa vẫn hoạt động khi Lâm đứng ngoài. [Chi tiết](phases/i03/FACTORY_NPC_PORTALS.md). I03-B06 kiểm tra khi tuyến gặp người chơi đứng chắn.

## I03-B06: Nhường lối ở cửa

Hai kịch bản Chromium desktop/375px mô phỏng kiểm chứng Lâm dừng, nhường người chơi rồi đi tiếp khi đã thông lối. I03 đạt kỹ thuật trong bản thử tuyến nhà máy ↔ Đông Thành. [Chi tiết](phases/i03/FACTORY_NPC_YIELD.md). Tiếp I04-B01.

## I04-B01: Công việc kiểm tra nhãn tại nhà máy

Trong ca và đúng chỗ, Lâm thực hiện chu kỳ nhấc/đọc/đặt nhãn mẫu trên cảnh; không đánh dấu các thùng H15 hộ người chơi. 3 Node và 2 Chromium desktop/375px mô phỏng đạt. [Phạm vi và bằng chứng](phases/i04/FACTORY_LABEL_WORK.md). Tiếp văn phòng và logistics.

## I04-B02: Kiểm tra phiếu lịch họp

Lý Mai tự thao tác với phiếu lịch họp; dừng khi mở H20 hoặc hết ca, không tự thay bản lưu. 7 Node và 4 Chromium desktop/375px mô phỏng qua. [Chi tiết](phases/i04/OFFICE_AGENDA_WORK.md). Tiếp logistics.

## I04-B03: Tôn Mỹ đóng gói ở chợ

Tôn Mỹ tự thao tác với gói giấy trong ca logistics. 4 Chromium desktop/375px mô phỏng đạt, gồm hành trình thật nhận công, kiểm tra hàng và bàn giao. I04 đạt kỹ thuật trong bản thử ba nghề. [Chi tiết](phases/i04/MARKET_PACKING_WORK.md). Tiếp I05.

## I05-B01: Quy tắc hội thoại sân bay

Bốn lượt NPC, một câu hỏi tự chọn của người chơi, phạm vi nghe, phiên hữu hạn và tạm dừng. 4 Node test qua; chưa hiển thị trên cảnh. [Chi tiết](phases/i05/AIRPORT_OVERHEARD_CORE.md).

## I05-B02: Hội thoại xuất hiện trong sân bay

Bong bóng theo đúng NPC, bảng ba dòng, hỏi thêm tự chọn và giọng đọc cục bộ nếu có. 2 Chromium desktop/375px mô phỏng qua; không bật mặc định. [Bằng chứng](phases/i05/AIRPORT_OVERHEARD_PREVIEW.md). Tiếp kiểm tra dừng/tiếp tục.

## I05-B03: Tạm ẩn và tiếp tục đúng lượt nói

Cử chỉ nhỏ nhận biết người nói, giữ yên nếu bật giảm chuyển động. Browser desktop/375px xác minh ẩn dài hơn một lượt và tiếp tục đúng câu. I05 đạt kỹ thuật trong bản thử sân bay. [Chi tiết](phases/i05/AIRPORT_OVERHEARD_PAUSE.md); tiếp I06.

## I06-B01: Giờ cửa hàng riêng với ca nhân viên

Quy tắc 08:00–20:00 trong game dùng giờ Life và luôn bảo toàn lối vào/ra ở lớp dữ liệu. 4 Node qua, chưa hiển thị. [Chi tiết](phases/i06/CONVENIENCE_HOURS_CORE.md). Tiếp B02 nối biển.

## I06-B02: Biển giờ và đường ra an toàn

Bảng trên cảnh đổi lúc 08:00 và 20:00; người còn bên trong vẫn tải lại và đi ra bằng cửa thật. 4 Chromium desktop/375px mô phỏng qua. [Chi tiết](phases/i06/CONVENIENCE_HOURS_SIGN.md). Chưa chặn khách vào; tiếp I06-B03.

## I06-B03: Vào đúng giờ, vẫn ra được khi đóng

Cửa hàng kiểm tra giờ lúc khách tới cửa. Lối ra, nhân viên bán lẻ, đồng hồ lỗi và bản mặc định vẫn dùng được. [Bằng chứng](phases/i06/CONVENIENCE_CUSTOMER_ENTRY.md). Tiếp theo nhà hàng; I06 chưa đóng toàn phạm vi.

## I06-B04: Giờ phục vụ nhà hàng Hutong

Biển theo giờ mô phỏng 10:00–21:00 riêng với ca làm. 6 Node và 14 Chromium desktop/375px mô phỏng qua, gồm ca làm nhà hàng H22. [Chi tiết](phases/i06/RESTAURANT_SERVICE_HOURS.md). Tiếp văn phòng.

## I06-B05: Giờ tiếp khách văn phòng

Biển ngoài văn phòng theo lịch ngày làm việc và báo thứ Hai sau giờ đóng thứ Sáu. 7 Node, 14 Chromium desktop/375px mô phỏng qua; giữ H20, cửa hàng và lối ra. [Chi tiết](phases/i06/OFFICE_VISITOR_HOURS.md). Tiếp bảng tàu mô phỏng.

## I06-B06: Bảng chuyến tàu mô phỏng

Ga Đông Trực Môn báo chuyến ngày sau khi qua 23:00, không đổi đường ra hay luật lên tàu. 9 Node và 2 Chromium desktop/375px mô phỏng qua. I06 đạt kỹ thuật ở các địa điểm thử, tiếp I07. [Chi tiết](phases/i06/DONGZHIMEN_DEMO_DEPARTURES.md).

## I07-B01: Người quen ở chợ dựa trên việc đã làm

Tôn Mỹ có thể nhận lại người đã hoàn thành bàn giao hợp lệ, từ ngày sau; không tạo điểm xã hội hoặc tiền công. 3 Node qua. [Chi tiết](phases/i07/MARKET_ACQUAINTANCE_CORE.md). Chưa ghép lời nhắn.

## I07-B02: Lời nhắn không lặp của Tôn Mỹ

Lời chào người quen dựa trên lần bàn giao đã có trả công, xuất hiện từ ngày sau. Đọc một lần rồi tải lại vẫn không lặp; 6 Chromium desktop/375px mô phỏng đạt. [Chi tiết](phases/i07/MARKET_ACQUAINTANCE_NOTE.md). Tiếp lựa chọn hỗ trợ thực tế.

## I07-B03: Giúp Tôn Mỹ hoặc từ chối

Đường đi, nhận đồ và bàn giao thật, trạng thái đang mang qua reload; từ chối không mất quyền chơi. 6 Node và 10 Chromium desktop/375px mô phỏng đạt. I07 đạt kỹ thuật trong bản thử Tôn Mỹ. [Chi tiết](phases/i07/MARKET_TAPE_FAVOR.md). Tiếp I08.

## I08-B01: Quy tắc khung hẹn sau ca

Hai giờ tự chọn ở chợ; đổi một lần hoặc hủy, từ chối, hết hạn không phạt. 3 Node qua. [Chi tiết](phases/i08/MARKET_APPOINTMENT_CORE.md). Chưa ghép lịch lưu hoặc cuộc gặp thực tế.

## I08-B02: Đặt, đổi, hủy hẹn với Tôn Mỹ

Lời mời tại NPC hiện có, giữ quyết định qua tải lại, không phí hoặc nhắc ngoài game. 8 Chromium desktop/375px mô phỏng đạt. Đã merge [#355](https://github.com/duongtuanvu/lingotrip/pull/355), `6761bd8`. [Chi tiết](phases/i08/MARKET_APPOINTMENT_BOOKING.md).

## I08-B03: Gặp Tôn Mỹ tại chợ

NPC hiện có đi bộ tới sạp, giữ đúng vùng bấm/va chạm, chỉ mở hội thoại khi hai người tới đúng chỗ. Không đổi ví, nghề hoặc dữ liệu Travel. [Bằng chứng và giới hạn](phases/i08/MARKET_APPOINTMENT_MEETING.md). I08 đạt kỹ thuật trong phạm vi bản thử chợ; không phải nghiệm thu production. [#356](https://github.com/duongtuanvu/lingotrip/pull/356), `adbcddb`: 8 Node, 16 Chromium desktop/375px mô phỏng đạt.

## I09-B01: Quy tắc thời tiết Bắc Kinh

Mô hình nắng/mây/mưa theo giờ và mùa trong game, dùng chung giữa các khu ngoài trời. Không tác động nội thất hoặc Travel. [Hồ sơ](phases/i09/BEIJING_WEATHER.md). Đã merge [#357](https://github.com/duongtuanvu/lingotrip/pull/357), `74a5480`.

## I09-B02A: Mưa nhìn thấy được ở Đông Thành

Nhãn chữ, lớp ánh sáng nhẹ và tối đa 24 vệt mưa; giảm chuyển động thì không có vệt động. Giữ cổng ra vào, dữ liệu và thời tiết sau tải lại. [Hồ sơ và ảnh gameplay](phases/i09/DONGCHENG_WEATHER_VISUAL.md). Đã merge [#358](https://github.com/duongtuanvu/lingotrip/pull/358), `171bbb2`. 6 Node và 10 Chromium desktop/375px đạt.

## I09-B02B: Âm nền phố và mưa

Tự chọn bật, đổi nguồn theo thời tiết, không tải trước và dừng trong nhà. [Hồ sơ](phases/i09/DONGCHENG_WEATHER_AUDIO.md). Đã merge [#359](https://github.com/duongtuanvu/lingotrip/pull/359), `6a6136d`. 12 Chromium, 3 lượt chạm lặp 375px, 2 hồi quy chợ và gói offline đạt.

## I09-B03: Lý Văn đi tới nhà chờ khi mưa

NPC hiện có dùng lối đi thật, cầm ô, chờ khi người chơi chắn và quay về khi thời tiết thay đổi. [Hồ sơ](phases/i09/DONGCHENG_RAIN_WALK.md). I09 đạt kỹ thuật trong phạm vi Đông Thành; không phải nghiệm thu production. [#360](https://github.com/duongtuanvu/lingotrip/pull/360), `3e88a6f`. 15 Node và 14 Chromium desktop/375px mô phỏng đạt.

## I10-B01: Luật sự kiện trả thẻ chỉ đường

Sự kiện tùy chọn có điều kiện trời mưa và NPC đã đến nhà chờ; câu học, tiến trình, khoảng nghỉ, kết thúc và khôi phục được kiểm tra ở core. [Hồ sơ](phases/i10/LIFE_RAIN_ROUTE_CARD_RULES.md). Đã merge [#361](https://github.com/duongtuanvu/lingotrip/pull/361), `2f722f7`. 14 Node đạt. Chưa nối vật thể hoặc màn hình học trong browser.

## I10-B02A: Nhật ký cục bộ của sự kiện

Khóa ghi đọc lại vị trí và giờ, không áp hiệu ứng trùng, không ghi lên Travel, kiểm tra bản lưu trước khi khôi phục. [Chi tiết](phases/i10/LIFE_RAIN_ROUTE_CARD_SESSION.md). Đã merge [#362](https://github.com/duongtuanvu/lingotrip/pull/362), `621e50b`. 6 Node đạt.

## I10-B02B: Trả thẻ cho Lý Văn trong cảnh

Thẻ hiện trên lối cạnh nhà chờ, có câu luyện đọc, chọn lại khi sai, tùy chọn từ chối, và bàn giao xác nhận tại NPC thật. [Hồ sơ và ảnh](phases/i10/DONGCHENG_ROUTE_CARD_PLAY.md). Đã merge [#363](https://github.com/duongtuanvu/lingotrip/pull/363), `afdf40a`. 9 Node và 16 Chromium desktop/375px mô phỏng đạt. Chưa xong Phase I10; còn tình huống công việc và giao thông.

## I10-B03A: Luật kiện thứ hai ở chợ

Dùng vòng đời sự kiện hiện có và mới mở khi có dữ liệu ca trả công và H16 đã xác nhận; chọn nhãn xanh dương cho kiện thứ hai, không thay đổi phiếu cũ hay lương. [Hồ sơ](phases/i10/MARKET_URGENT_PARCEL_RULES.md). Đã merge [#364](https://github.com/duongtuanvu/lingotrip/pull/364), `b0ddfc0`. 7 Node đạt. Chưa nối cảnh.

## I10-B04A: Luật lỡ chuyến mô phỏng ở Đông Trực Môn

Chỉ phát sinh sau khi tự ghim chuyến và giờ đã qua, xác nhận chuyến kế tiếp từ giờ game, không mua vé hay ghi Travel. [Hồ sơ](phases/i10/DONGZHIMEN_MISSED_DEPARTURE_RULES.md). Đã merge [#365](https://github.com/duongtuanvu/lingotrip/pull/365), `1bb84cf`. 8 Node đạt.

## I10-B04B: Lỡ chuyến và hỏi nhân viên tại ga

Ghim chuyến tại bảng, nếu lỡ thì gặp Hà, chọn lại khi sai, xác nhận và tải lại. Rời ga đóng lần ghim, không mua vé hay ghi Travel. [Hồ sơ và ảnh](phases/i10/DONGZHIMEN_MISSED_DEPARTURE_PLAY.md). Đã merge [#366](https://github.com/duongtuanvu/lingotrip/pull/366), `7284c95`. 10 Node và 6 Chromium desktop/375px đạt.

## I10-B03B: Chuẩn bị kiện hàng thứ hai trong cảnh chợ

Tôn Mỹ giao việc tùy chọn, bàn đóng gói có hộp thực, chọn đúng nhãn rồi bàn giao; có tải lại, từ chối an toàn và giữ H16/tiền công. [Hồ sơ](phases/i10/MARKET_URGENT_PARCEL_PLAY.md). I10 đã có ba lát cắt kỹ thuật trong bản thử; không phải nghiệm thu production. Đã merge [#367](https://github.com/duongtuanvu/lingotrip/pull/367), `dea9d2a`: 10 Node và 8 Chromium desktop/375px mô phỏng đạt.

## I11-B01: Luật dạo hồ Bắc Hải cuối tuần

Lời mời tùy chọn theo lịch Life, không trùng ca. Chỉ xác nhận khi đúng Marta và người chơi tới điểm ngắm hồ thật. [Hồ sơ](phases/i11/BEIHAI_WEEKEND_WALK_RULES.md). Chưa nối màn hình hay NPC trong cảnh.

## I11-B02: Dạo hồ Bắc Hải chơi được trong bản thử

Marta đi thật trên bản đồ, lưu lời mời theo hồ sơ Life và chỉ ghi hoàn thành tại điểm ngắm hồ sau khi cả hai cùng tới. Đã sửa lỗi tuyến đi tới đúng vị trí nhưng không mở xác nhận. Ví, lịch làm và Travel không thay đổi. [Bằng chứng desktop/mobile và phạm vi kiểm thử](phases/i11/BEIHAI_WEEKEND_PLAY.md). I11 đạt kỹ thuật trong bản thử; không phải nghiệm thu production. Tiếp theo I12, chưa sang J.

## I12-B01: Hai luồng chuyển ngày có kiểm thử trình duyệt

Tách luồng ca làm và giờ mở cửa văn phòng khỏi luồng lỡ tàu ở Đông Trực Môn. Hai luồng dùng đồng hồ trong game, tải lại và kiểm tra không đổi ví hoặc dữ liệu Travel. [Bằng chứng](phases/i12/FRIDAY_SATURDAY.md). Chưa khép vòng trong một lượt chơi, chưa kết luận nghiệm thu I12 hoặc production.

## I12-B02: Cùng một hồ sơ đi làm, về nhà rồi tới Bắc Hải

Một lượt chơi thật từ văn phòng thứ Sáu qua căn hộ, ngủ, tải lại rồi tới Bắc Hải gặp Marta và xác nhận dạo hồ. Hai lượt Chromium desktop/375 px đạt; hai lượt WebKit Linux ở ga đạt sau khi chờ đủ đường đi thật. Có thêm 8 bài theo phạm vi ở 320 px và ngang 812×375. [Hồ sơ và ảnh](phases/i12/OFFICE_HOME_BEIHAI.md). Chưa chốt Phase I hoặc production.

## I12-B03: Hồi quy đồng hồ, NPC và đo hiệu năng Bắc Hải

22 bài Chromium theo phạm vi desktop/375 px đạt sau khi sửa cách ghi chuỗi động tác Lâm trong test; không thay đổi app. Phép đo Bắc Hải có 6 lượt trên ba viewport; mô phỏng 320 px dọc vẫn có khung dài hơn desktop dưới tải chung. [Bài kiểm thử](phases/i12/REGRESSION_EVIDENCE.md) và [số liệu](phases/i12/PERFORMANCE.md). Chưa nghiệm thu hiệu năng thiết bị thật và chưa đóng I12.

## I12-B04: Khép vòng nghiệm thu kỹ thuật Phase I

Cùng một hồ sơ nghề nhà máy bắt đầu ca bằng đồng hồ thật trong game, nghe hai NPC ở sân bay, đi qua taxi và cửa xưởng, thực hành 4 nhãn với một lựa chọn sai rồi sửa đúng, tải lại và quan sát Lâm rời xưởng lúc 13:00. 2/2 Chromium desktop/375 px đạt. Kết hợp với hành trình qua đêm và ngày nghỉ B02 cùng hồi quy/hiệu năng B03, Phase I đạt kỹ thuật trong bản thử Bắc Kinh. Chưa nghiệm thu sản xuất hay hiệu năng thiết bị thật. [Hồ sơ](phases/i12/FACTORY_CORRIDOR.md).

## J01-B01A: Báo giá thử tại sạp chuối

Dùng sạp trái cây và Tôn Mỹ đã có, báo giá theo số quả chuối, kiểm tra giá và mã giỏ độc lập. [Hồ sơ](phases/j01/BANANA_QUOTE.md). Chưa có thu tiền, hàng trong túi hay UI checkout; tiếp theo là xác nhận trên ví/túi hiện tại.

## J01-B01B: Tồn kho và giao dịch chuối mô phỏng

Dùng sổ Life hiện có, tồn thử hữu hạn, một lần trừ tiền và biên nhận theo sổ giao dịch. 6 Node cho giao dịch cộng 5 Node báo giá đạt; G09 đi qua bài test giữ nguyên biên nhận. [Hồ sơ](phases/j01/BANANA_INVENTORY.md). Chưa nối writer hoặc UI, chưa deploy.

## J01-B01C: Cùng khóa ví Life, không ghi lại khi thử lại

Đã thêm lệnh mua kiểm tra lại vị trí người chơi và Tôn Mỹ bên trong khóa; xác minh đúng revision, ghi một lần và không đụng Travel. [Hồ sơ](phases/j01/WALLET_LOCK.md). Chưa có nút mua và chưa nghiệm thu giao dịch qua giao diện.

## J01-B01D: Luồng mua chuối chơi được trong bản thử

Sạp trái cây, cân, bàn đóng gói và Tôn Mỹ dùng cùng cảnh chợ. Hủy, thiếu tiền hoặc đổi tab không làm trừ thêm; biên nhận tồn tại qua tải lại và Travel/G09 giữ nguyên. [Luồng kiểm thử và ảnh](phases/j01/BEIJING_BANANA_PILOT.md). Chuối là lát cắt đầu tiên, chưa hoàn thành J01. Tiếp theo giỏ nhiều món với cà chua và gạo.

## J01-B02A: Báo giá nhiều dòng, tách giá theo quả và theo khối lượng

Cà chua theo quả và gạo theo bước 100 g, liên kết đúng vật thể/từ vựng, mã v2 kiểm tra độc lập và biên nhận v1 giữ nguyên. [Hồ sơ](phases/j01/MIXED_BASKET_V2.md). Chưa bật giao dịch hay UI cho giỏ v2.

## J01-B02B: Giỏ nhiều món tính một lần trừ và ghi chung khóa ví

Tồn chuối dùng chung với v1, cà chua theo quả và gạo theo phần 100 g. Giao dịch không rò tồn khi giỏ thất bại, và biên nhận v2 khóa đúng tổng từ lịch sử. [Hồ sơ](phases/j01/MIXED_BASKET_PAYMENT.md). UI v2 chưa nối; không bật mặc định hoặc deploy.

## J01-B02C: Mua nhiều món trong bản thử Bắc Kinh

Đến sạp gạo và rau củ, chọn 500 g gạo và hai quả cà chua, cân 760 g mô phỏng, đóng gói rồi xác nhận ¥7,00 ở Tôn Mỹ. Ví trừ đúng một giao dịch, biên nhận qua tải lại; chế độ chuối cũ, G09, logistics và Travel không đổi. [Hồ sơ](phases/j01/BEIJING_MIXED_MARKET_PILOT.md). Chưa nghiệm thu J01 hoặc triển khai production.

## J01-B03A: Báo giá tỏi và xác minh đường đi tới quầy

Rổ hành/gừng/tỏi dùng vật thể và từ vựng có sẵn. Báo giá v3 cho tỏi giữ nguyên mã v1/v2. [Hồ sơ](phases/j01/GARLIC_QUOTE.md). 21 Node và 2 Chromium đường đi đạt. Chưa nối mua tỏi; khay trứng/quầy thịt mới ở mức phác thảo không chặn lối đi.

## J01-B03B: Giao dịch tỏi v3 dùng cùng khóa ví

SKU tỏi, kho hữu hạn và một lần trừ cho toàn bộ giỏ đã nối vào writer, giữ v1/v2/G09 và Travel. [Hồ sơ](phases/j01/GARLIC_WALLET.md). Chưa nối chọn tỏi trong giao diện.

## J01-B03C: Mua tỏi chơi được trong bản thử

Mua hai củ tỏi cùng 500 g gạo qua hai sạp thật, cân, đóng gói và Tôn Mỹ. V3 trừ đúng 640 fen một lần, giữ biên nhận sau tải lại và lịch sử v1/v2/G09/Travel. [Hồ sơ](phases/j01/GARLIC_SHOPPING_PILOT.md). Tiếp theo đưa vật thể trứng và thịt vào cảnh; chưa hoàn thành J01 hoặc deploy.

## J01-B03D: Khay trứng và tủ thịt trong cảnh chợ

Hai vật thể có hình, điểm tiếp cận và tương tác riêng trong bản thử. Kiểm tra đường đi đến cân, bàn đóng gói và Tôn Mỹ; không phát sinh giao dịch khi xem. 8 Node và 6 Chromium desktop/375 px theo phạm vi. [Hồ sơ và ảnh gameplay](phases/j01/EGG_AND_MEAT_IN_SCENE.md). Chưa mở bán, chưa deploy.

## J01-B03E: Câu mẫu và báo giá trứng, thịt gà đóng khay

Giỏ có món mới dùng v4, giữ v1–v3 cho giỏ cũ. Trứng tính theo quả; thịt gà mua nguyên khay 300 g. Typecheck, lint/format phạm vi và 44 Node đạt. [Hồ sơ](phases/j01/FRESH_FOOD_QUOTE.md). Chưa nối giao diện/thu tiền hay deploy.

## J01-B03F: Tồn kho và thanh toán trứng, thịt gà

v4 dùng khóa ví Life và một lần trừ cho cả giỏ; thiếu tiền/hàng không ghi một phần, biên nhận đọc lại sau tải. 49 Node theo phạm vi và 4 Chromium desktop/375 px ở tầng ghi ví dùng Web Locks và LocalStorage thật; chưa nối giao diện chọn hàng. [Hồ sơ](phases/j01/FRESH_FOOD_PAYMENT.md). Không deploy.

## J01-B03G: Chốt luồng mua thực phẩm ở chợ Bắc Kinh

Người chơi chọn hai quả trứng và một khay gà tại đúng vật thể, cân 410 g, đóng gói, xác nhận với Tôn Mỹ và mở lại biên nhận ¥14,00 sau tải. Mốc J01 đạt trong bản thử kỹ thuật; G09/Travel và giỏ cũ vẫn độc lập. [Bằng chứng](phases/j01/FRESH_FOOD_GAMEPLAY.md). Tiếp theo J02: nấu, bày, ăn và dọn ở căn hộ. Chưa phát hành production.

## J02-B01A: Công thức và hành trình bếp–bàn–bếp

Món trứng xào cà chua dùng hai quả cà chua và hai quả trứng. Từng bước có câu mẫu tiếng Trung, pinyin, tiếng Việt và đúng vật thể trong căn hộ, không đổi bố cục. [Hồ sơ](phases/j02/TOMATO_EGG_RECIPE.md). Chưa trừ nguyên liệu hay mở tính năng nấu trong trò chơi.

## J02-B01B1: Tiêu hao nguyên liệu và trạng thái món trong bộ nhớ

Nấu tiêu hao đúng hai quả trứng và hai quả cà chua, không trừ tiền và không sửa biên nhận chợ. Trạng thái tái dựng qua năm mốc nhật ký; ca thiếu hàng, sai bước, cạn chỗ, đọc lại và lặp thao tác có kiểm thử. [Hồ sơ](phases/j02/MEAL_TRANSACTION.md). Chưa ghi dữ liệu từ gameplay.

## J02-B01B2: Lưu nguyên tử và kiểm tra mã thuê căn hộ

Lệnh bếp dùng cùng khóa ví, chỉ ghi khi còn hạn thuê và đúng vị trí/phiên cảnh. Lặp thao tác không trừ thêm nguyên liệu. [Hồ sơ](phases/j02/MEAL_WALLET_LOCK.md). Chưa nối bếp/bàn vào giao diện nên chưa chơi được J02.

## J02-B01C1: Nấu, bày, ăn và dọn chơi được trong căn hộ thử

Tương tác trực tiếp với bếp/bàn, đĩa hiện đúng chỗ và phục hồi khi tải lại. Thử các bước trong căn hộ trên trình duyệt; chưa chứng minh toàn tuyến mua–về–nấu. [Hồ sơ và ảnh](phases/j02/PLAYABLE_HOME_MEAL.md).

## J02-B01C2: Cùng nhân vật đi chợ, về nhà và nấu

Mua hai quả cà chua và hai quả trứng ở chợ (370 g mô phỏng, ¥5,00), đi qua Hutong và Đông Thành vào căn hộ, nấu, tải lại, bày, ăn và dọn. Biên nhận thanh toán còn nguyên, không trừ thêm tiền khi nấu. 58 Node, 2 Chromium desktop/375 px và 1 WPE WebKit 375 px đạt theo phạm vi. [Hồ sơ và ảnh](phases/j02/MARKET_TO_MEAL_JOURNEY.md). J02 đạt trong bản thử; chưa phát hành.

## J03-B01A: Cơ chế lưu bộ đồ cho tủ căn hộ

Đổi đúng trang phục, không ghi đè nhân vật đã chỉnh ở tab khác, không tạo bản ghi khi chọn lại bộ đang mặc. 11 ca Node đạt theo phạm vi. [Hồ sơ](phases/j03/WARDROBE_SAVE.md). Tương tác tủ trong game là bước tiếp theo.

## J03-B01B: Thay trang phục ở tủ thật trong căn hộ

Tủ cho chọn bộ thường ngày/công sở, chỉ ghi nếu còn hạn thuê và nhân vật đứng cạnh tủ. Giữ giờ, ví, vị trí và toàn bộ hồ sơ ngoài bộ đồ; tải lại vẫn mặc đúng bộ. 12 Node, 8 Chromium desktop/375 và 1 WPE WebKit 375. [Hồ sơ và ảnh](phases/j03/WARDROBE_IN_APARTMENT.md). Chưa deploy.

## J03-B02A: Hành động vệ sinh và giờ trong game

Rửa mặt 5 phút, tắm 15 phút mô phỏng. Luồng từ chối thao tác chạm/vượt giờ trả phòng hoặc lệnh đã cũ; không sửa ví. 23 Node đạt theo phạm vi. [Hồ sơ](phases/j03/CARE_CLOCK.md). Chưa có cửa phòng tắm hoặc ghi dữ liệu trong gameplay.

## J03-B02B: Rửa mặt và tắm sau cửa riêng

Cửa đặt ở tường căn hộ, chạm và đi đến được. Rửa mặt cộng 5 phút, tắm cộng 15 phút mô phỏng; chỉ đồng hồ đổi, hết thuê không ghi. [Hồ sơ và ảnh](phases/j03/PRIVATE_HOME_CARE.md). Tiếp theo giặt/phơi; chưa phát hành.

## J03-B03A: Thời gian tùy chọn cho giặt/phơi đồ

Quy tắc 20 phút trong game, tách khỏi lệnh vệ sinh, chỉ trong lượt thuê còn đủ giờ. 27 Node theo phạm vi đạt. [Hồ sơ](phases/j03/LAUNDRY_CLOCK.md). Chưa nối vật thể hoặc ghi dữ liệu từ gameplay.

## J03-B03B: Tương tác thật với rổ và giàn phơi

Có thể chọn giặt/phơi 20 phút, không trừ tiền hoặc đổi bộ đang mặc. Tùy chọn chỉ có trong lượt thuê còn hiệu lực. [Hồ sơ và ảnh](phases/j03/LAUNDRY_IN_APARTMENT.md). Chưa nghiệm thu vòng nghỉ và thức dậy cùng các hoạt động.

## J03-B04: Sinh hoạt từ buổi tối tới sáng cùng một nhân vật

Đổi đồ, tắm, giặt/phơi, ngủ và thức dậy 08:00 hôm sau; tải lại vẫn giữ đủ bộ đồ, vị trí, món cũ và ví. Hai Chromium desktop/375 và một WPE WebKit Linux 375 đạt. [Hồ sơ và ảnh](phases/j03/EVENING_TO_MORNING.md). J03 đạt trong bản thử; tiếp theo J04.

## J04-B01A: Chọn hai vị trí chậu an toàn

Tạo bố cục xem trước tách khỏi dữ liệu lưu, kiểm tra không chồng đồ, không chặn cửa/giường hoặc các điểm sinh hoạt có bật. 10 Node đạt theo phạm vi. [Hồ sơ](phases/j04/SAFE_PLANT_PLACEMENT.md). Chưa mua được hoặc đặt vật thể trong game.

## J04-B01B1: Mua một lần, đổi chỗ hoặc cất chậu

Giá mô phỏng ¥8,00, chỉ trừ một lần; dời/cất không trừ tiền và giữ quyền sở hữu. Từ chối nếu hết thuê hoặc vị trí chặn đường. 15 Node ở phạm vi kiểm tra đạt. [Hồ sơ](phases/j04/PLANT_OWNERSHIP.md). Chưa nối gameplay.

## J04-B01B2: Khóa ghi mua/đặt cây và quyền thuê

Cùng hai yêu cầu chỉ mua một lần; việc đặt không trừ thêm và cần đứng thật cạnh bàn, còn thuê. 16 Node đạt theo phạm vi. [Hồ sơ](phases/j04/PLANT_WALLET_LOCK.md). Chưa có giao diện hoặc cây trong cảnh.

## J04-B01C: Mua, đặt, dời và cất chậu trong cảnh

Tại bàn hồ sơ thuê có thể mua chậu cây ¥8,00 mô phỏng, chọn hai vị trí thật và cất. Tải lại giữ nguyên phương án; chỉ lần mua trừ tiền. [Hồ sơ và ảnh](phases/j04/PLANT_IN_APARTMENT.md). Mục J04-B01 hoàn thành trong bản thử; dọn/sửa vẫn còn.

## J04-B02: Lau bàn mà không làm mất bữa ăn

Thao tác tại bàn thật trong bản thử, mất 5 phút mô phỏng, không trừ tiền. Nếu bàn còn món ăn hoặc đĩa thì vẫn phải làm đúng bước J02. [Hồ sơ kiểm thử](phases/j04/WIPE_THE_TABLE.md). J04-B03 sửa đồ nội thất là batch kế tiếp.

## J04-B03: Sửa vỏ đệm ghế sofa

Thao tác tại ghế thật trong căn hộ. Hình dáng đệm thay đổi ngay trong cảnh, không phải đổi map; trạng thái giữ khi tải lại. Lượt thuê hợp lệ, không đổi footprint, số dư, đồng hồ hay bữa ăn. [Hồ sơ kiểm thử](phases/j04/SOFA_REPAIR.md).

## J04-B04: Vòng chăm sóc căn hộ trên một hồ sơ

Trên cùng hồ sơ, đã nấu món, mua và đặt chậu, sửa vỏ đệm, lau bàn, bày món và tải lại. Chỉ chậu trừ ¥8,00 mô phỏng; lau bàn cộng 5 phút; khi bàn có món thì không thể lau. [Bằng chứng](phases/j04/HOME_MAINTENANCE_JOURNEY.md). J04 đạt nghiệm thu kỹ thuật trong bản thử, chưa phát hành.

## J05-B01A: Nhật ký bữa solo và ví Life

Dùng lại thực đơn và bước ăn của v7; hóa đơn Life có khóa riêng. Hai lần đồng thời chỉ có một khoản chi; nếu bị gián đoạn giữa ghi ví và ghi hóa đơn, tải lại có thể khôi phục mà không trừ lại. [Bằng chứng kiểm thử](phases/j05/SOLO_DINING_SETTLEMENT.md). Chưa nối cảnh và chưa nghiệm thu bữa solo.

## J05-B01B: Bữa solo đã chơi được tại nhà hàng

Bản thử: tương tác ghế, gọi món, ăn và trả một lần bằng ví Life; biên lai hiện sau tải lại. Dock gọn bên cạnh nhân vật, có kiểm thử và [ảnh thật trên mobile 375 px](phases/j05/SOLO_DINING_BROWSER.md). Chuyển J05-B02 đi ăn với bạn.

## J05-B02A: Lời mời ăn tối từ Tôn Mỹ

Sau cuộc gặp I08 thật, người chơi có thể nhận, từ chối hoặc hủy lời mời ăn tối lúc 18:30 ngay tại chợ. Tải lại giữ nguyên lựa chọn; không tiêu tiền hoặc tự đổi giờ. [Bằng chứng](phases/j05/DINNER_INVITATION.md). Chưa có Tôn Mỹ trong nhà hàng trước B02B.

## J05-B02B: Gặp Tôn Mỹ tại bàn 1

Trong bản thử, Tôn Mỹ xuất hiện cạnh ghế đối diện khi đã nhận lời và tới trong khung giờ hẹn. Bấm ghế của người chơi rồi trò chuyện ngay bên cạnh bàn. [Bằng chứng trình duyệt](phases/j05/DINNER_COMPANION.md). Chưa có tư thế ngồi riêng và chưa ghi ký ức bữa ăn chung; cả hai thuộc B02C.

## J05-B02C1: Xác minh ký ức sau bữa ăn

Buộc cùng phiên hội thoại, đúng ghế và lời mời, có biên lai trả tiền Life đã lưu. Ghi một ký ức, không thu thêm. [Kiểm thử](phases/j05/DINNER_MEMORY_PROOF.md). Chưa nối thao tác trong cảnh và câu chào ở chợ.

## J05-B02C2: Ngồi ăn cùng Tôn Mỹ và gặp lại ở chợ

Tôn Mỹ có tư thế ngồi riêng khi người chơi vào đúng ghế. Sau khi đã trò chuyện lúc dùng bữa và thanh toán qua ví Life, người chơi có thể chủ động ghi nhớ. Quay về chợ trên cùng hồ sơ thấy lời cảm ơn, không bị tính thêm. [Bằng chứng](phases/j05/SHARED_DINNER_JOURNEY.md). Bữa ăn chung đã kiểm chứng trong bản thử; tiếp theo là quán cà phê.

## J05-B03A: Quán cà phê trong ngõ Hutong

Trong bản thử Life Bắc Kinh, đã qua cửa thật để vào quán, tới Lâm Hiểu, tải lại giữ vị trí rồi đi ra cửa. Tắt cờ khi lưu trong quán thì quay về vị trí an toàn ở Hutong và tiếp tục ghi được vị trí. [Bằng chứng](phases/j05/BEIJING_CAFE_ROOM.md). Chưa gọi đồ hoặc trả tiền trên giao diện.

## J05-B03B: Gọi nước và hóa đơn riêng của café

Dùng chung ví Life nhưng chỉ trừ tiền sau bước uống và xin hóa đơn tại đúng quầy. Hai tab xác nhận cùng lúc chỉ trừ một lần. Mở lại sau lỗi ghi có thể phục hồi hóa đơn không trừ thêm; hóa đơn nhà hàng và dữ liệu Travel/London không đổi. [Hồ sơ](phases/j05/CAFE_SETTLEMENT.md). Chưa nối giao diện.

## J05-B03C: Chơi trọn lượt tại quán café ở Hutong

Gọi đồ uống với Lâm Hiểu, lấy ly ở quầy, uống tại bàn rồi xin hóa đơn và thanh toán Life. Có ly trong cảnh; tải lại giữ biên lai và cửa thật trở về Hutong. [Bằng chứng](phases/j05/BEIJING_CAFE_JOURNEY.md). Tiếp theo là trải nghiệm buổi tối.

## J05-B04: Trà nóng và nước chanh buổi tối

Quán Hutong có thêm đồ uống không cồn từ 18:00 đến trước 21:00 trong bản thử. Người chơi có thể không gọi. Món đã gọi trước giờ đóng vẫn nhận, uống và thanh toán đúng một lần sau 21:00. [Bằng chứng](phases/j05/EVENING_CAFE.md). Không phải quán nhậu riêng; vẫn còn phần chia hóa đơn theo đồng ý.

## J05-B05A: Xác minh thỏa thuận trả riêng theo món

Chỉ áp dụng cho đúng bàn, cùng lời hẹn và hóa đơn chưa trả. Đồng ý hoặc từ chối không làm đổi ví; biên lai trả riêng chỉ hiện với khoản Life đúng giá, không cộng tiền món của Tôn Mỹ. [Hồ sơ](phases/j05/ITEMIZED_BILL_CONSENT.md). Chưa nối cảnh.

## J05-B05B: Trả riêng theo món trong cảnh nhà hàng

Tôn Mỹ có bát mì bò riêng và chủ động đề nghị trả riêng. Người chơi có thể từ chối hoặc xác nhận; khi đồng ý, màn hình hiện từng món và tổng hai món nhưng ví Life chỉ trừ phần người chơi đã gọi. Biên lai sau tải lại giữ nguyên. [Kiểm thử và ảnh mobile](phases/j05/ITEMIZED_DINNER_JOURNEY.md).

## J05-B06A: Quán ăn tối Đông Ngõ ở Hutong

Có lối vào riêng, bàn chung, quầy trà, đèn vàng và nhân viên Từ An. Đi qua cửa thật, lưu vị trí trong quán, quay ra đúng cửa; tắt cờ vẫn trở về Hutong và lưu tiếp được. [Bằng chứng](phases/j05/EAST_HUTONG_BISTRO.md). Chưa gọi món hay tính tiền trong địa điểm này.

## J05-B06B1: Quy tắc và menu phục vụ Đông Ngõ

Đã tách quy tắc phục vụ để dùng chung với café nhưng giữ menu, mã lượt và biên lai riêng cho từng quán. Đông Ngõ có hồng trà nóng 8 CNY và sữa đậu nành ấm 10 CNY; chỉ gọi mới từ 18:00 đến trước 22:00 theo đồng hồ trong game. [Kiểm thử](phases/j05/EAST_HUTONG_BISTRO.md#j05-b06b1--quy-tắc-phục-vụ). Chưa nối thao tác, lưu lượt hoặc tính tiền trong cảnh.

## J05-B06B2: Hoàn tất dịch vụ không cồn tại Đông Ngõ

Có thể đi vào quán, gọi đồ với Từ An, mang ly từ quầy đến bàn, uống, xin hóa đơn, trả tiền một lần, tải lại và ra đúng cửa. Không bật rượu bia. [Kiểm thử và ảnh](phases/j05/EAST_HUTONG_BISTRO.md#j05-b06b2--chơi-trọn-lượt-ở-đông-ngõ). J05 đạt kỹ thuật trong bản thử Bắc Kinh; chuyển J06. Không phải nghiệm thu production.

## J06-B01: Cầu lông tại Bắc Hải

Tập ba lượt với Lâm Ninh tại sân có lưới, vật thể và hai điểm đón cầu. Vị trí thật của nhân vật quyết định thao tác trả cầu; có đường cầu, chế độ giảm chuyển động, giờ mở sân và quyền nghỉ. Không tính phí hoặc sửa ví, đồng hồ và dữ liệu chuyến đi. [Kiểm thử và ảnh](phases/j06/BEIHAI_BADMINTON.md). J06 đạt kỹ thuật trong bản thử Bắc Kinh; tiếp theo J07. Không phải nghiệm thu production.

## J07-B01: Hộp thư và lịch Life

Điện thoại hiển thị lời nhắn Vương Lệ sau buổi thực hành thật và sang ngày mới, dùng lại trạng thái đã đọc ở khách sạn. Lịch hiển thị ca làm, ca học và bữa tối Tôn Mỹ đã nhận lời theo thời gian trong game; chỉ đọc, không chạm ví và không thay lời mời. [Hồ sơ và ảnh](phases/j07/LIFE_PHONE.md). Tiếp tục J07-B02; chưa phát hành production.

## J07-B02: Phản hồi, ghi chú và nhắc ôn trong điện thoại

Phản hồi Vương Lệ là một câu soạn sẵn sau khi đọc lời nhắn đã mở khóa. Ghi chú ôn lưu tại máy có thể sửa, xóa hoặc hẹn ngày mai trong game, không có quyền điện thoại thật hay phần thưởng. [Bằng chứng](phases/j07/LIFE_PHONE.md#j07-b02--phản-hồi-và-ghi-chú-ôn-tập). J07 đạt kỹ thuật trong bản thử Bắc Kinh; tiếp tục J08. Chưa deploy.

## J08-B01: Thiệp sinh nhật tự chọn với Tôn Mỹ

Dựa vào quan hệ I07 đã xác minh; có lời mời tự chọn, làm thiệp tại bàn, trao tay tại chợ và ghi nhớ lời chúc sau tải lại. Từ chối không phạt. Không thay ví, đồng hồ, lịch hẹn hoặc dữ liệu Travel/London. [Bằng chứng](phases/j08/SUN_BIRTHDAY.md). J08 còn nhánh gia đình/bạn bè theo hồ sơ, không chuyển J09.

## J08-B02: Hỏi thăm người thân hoặc bạn tại căn hộ

Hồ sơ có hợp đồng thuê còn hiệu lực có thể chọn hai hội thoại hư cấu trên điện thoại khi thực sự ở trong căn hộ, hoặc để lúc khác mà không bị phạt. Lời hỏi và câu trả lời giữ lại sau tải lại, không có gửi liên hệ thật và không đổi ví hay giờ. [Hồ sơ](phases/j08/HOME_CHECKIN.md). Chuyển J08-B03, chưa nghiệm thu toàn J08.

## J08-B03: Giúp đồng nghiệp Lý Mai

Sau H14, có thể chọn giúp lấy biên bản từ tủ thật hoặc từ chối. Chọn nhầm có hướng dẫn; chọn đúng rồi trao thì Lý Mai nhớ sau tải lại. Không trừ hay thưởng tiền, và giao diện công việc cũ vẫn mở được. [Hồ sơ](phases/j08/OFFICE_FRIENDSHIP.md). J08 đạt kỹ thuật trong phạm vi bản thử Bắc Kinh; không bật nội dung tình cảm hoặc deploy. Tiếp tục J09.

## J09-B01: Tiết kiệm tự nguyện trong Ví Life

Để dành 5 CNY theo tuần trong game hoặc trả nguyên khoản của một tuần về ví, chỉ ghi khi người chơi xác nhận. Tổng tài sản không đổi và hai thao tác không tăng thu/chi. [Kiểm thử và ảnh](phases/j09/WEEKLY_SAVINGS.md). Còn giới hạn bút toán của sổ gốc, chưa phát hành; tiếp tục J09-B02.

## J09-B02: Gia hạn thuê căn hộ

Xem báo giá tại bàn hợp đồng trong 72 giờ cuối, trả trước 35 CNY mô phỏng cho 14 đêm nếu chủ động xác nhận. Kỳ cũ giữ tới 12:00, kỳ mới tiếp nối, không tự thu hay ghi trùng. [Hồ sơ](phases/j09/APARTMENT_RENEWAL.md). Chuyển J09-B03 để xử lý chỗ hoàn tiết kiệm khi sổ gần đầy và chuẩn bị kỳ lương; chưa deploy.

## J09-B03: Bảo toàn giao dịch hoàn tiết kiệm

Các đường ghi Ví Life cùng giữ một chỗ và đủ dư địa số dư cho mỗi khoản để dành chưa trả. Chỗ dự phòng bữa ăn giữ riêng trong cùng sổ. Save cũ vẫn đọc được và không bị cắt. [Hồ sơ](phases/j09/WALLET_RETURN_RESERVE.md). Tiếp J09-B04 nhận gộp công logistics chưa lĩnh.

## J09-B04: Nhận tiền công logistics theo tuần

Tôn Mỹ cho xem các ngày làm thật đã hoàn tất nhưng chưa lĩnh trong tuần đã kết thúc sớm nhất. Xác nhận ghi một lần sang Ví Life bằng mã cũ của từng ca; vẫn có thể lĩnh từng ngày. Cờ mặc định không đổi. [Kiểm thử và giới hạn](phases/j09/LOGISTICS_WEEKLY_PAY.md). J09 đạt kỹ thuật trong bản thử Bắc Kinh; tiếp tục J10, không triển khai production.

## J10-B01: Kế hoạch cuộc sống cho hai nghề

Mục tiêu và hoàn cảnh nhân vật điều chỉnh tuyến gợi ý. Chỉ đọc bằng chứng từ gameplay; không đánh dấu hoàn thành khi mở bảng và không thay dữ liệu ngoài phạm vi. [Hồ sơ thử nghiệm](phases/j10/PROFILE_STORY_PLAN.md). Tiếp theo J10-B02 để đổi mục tiêu mà không mất cột mốc.

## J10-B02: Đổi mục tiêu trong kế hoạch

Người chơi chọn, xem lại và tự lưu mục tiêu. Cùng hồ sơ và khóa với Studio, chỉ thay đúng trường mục tiêu, không bố trí lại cảnh đang đi và không thay cột mốc. Bản sửa cũ không được ghi đè thông tin từ tab khác. [Hồ sơ](phases/j10/CHANGE_LIFE_GOAL.md). Tiếp theo J10-B03.

## J10-B03: Hai cách ôn báo lịch họp

Sau khi chốt lịch H20, người chơi có thể ôn tại bàn hoặc luyện báo với Lý Mai. Phương án giờ/phòng và địa điểm tương tác được kiểm tra lại; chọn sai không ghi, chọn đúng lưu câu ôn và giữ kết quả qua tải lại. [Hồ sơ](phases/j10/OFFICE_STORY_REVIEW.md).

## J10-B04: Đổi nghề tại điểm an toàn

Đổi logistics ↔ văn phòng ở phố Đông Thành; đúng vị trí cũ, không mất ví hay cột mốc. Ca hiện tại chưa bàn giao và tiền công chưa lĩnh chặn đổi. [Hồ sơ](phases/j10/SAFE_CAREER_SWITCH.md). Khép phần kỹ thuật J10 trong hai tuyến mẫu và bắt đầu J11.

## J11-B01/B02: Hai tuyến chơi từ hồ sơ mới

Logistics tới chợ qua các cửa thật, làm hai ca khác nhau và nhận công mỗi ca một lần. Lễ tân tự nhận công, đặt phòng, nghỉ qua đêm và tiếp tục được ngoại tuyến trên Chromium. [Logistics](phases/j11/FRESH_LOGISTICS.md) · [Lễ tân](phases/j11/FRESH_HOSPITALITY.md). Chưa đủ bằng chứng cho vòng nhiều tuần hoặc phát hành.

## J11-B03: Tuần công logistics từ hồ sơ mới

Chơi đủ năm ca tại chợ; đã lĩnh 6 CNY ngày đầu. Tuần sau Tôn Mỹ trả gộp đúng 24 CNY còn lại, không ghi khi hủy và không lặp sau tải lại. [Hồ sơ](phases/j11/FIRST_WEEK_PAYROLL.md). Còn nhánh cuối tuần và vòng sinh hoạt dùng tiền công.

## J11-B04: Cuối tuần lễ tân ở Bắc Hải

Hồ sơ mới, công và phòng thật trong game; sau ca thứ Bảy, đi qua các cửa tới công viên. Có thể đóng lời mời, quay lại trả cầu rồi nghỉ mà không bị phạt hoặc thay ví. [Hồ sơ](phases/j11/HOSPITALITY_WEEKEND.md). Tiếp J11-B05.

## J11-B05: Bữa đầu ở căn hộ từ tiền công

Hồ sơ logistics mới làm bảy ca, nhận 42 CNY; mua nguyên liệu mất 5 CNY, thuê nhà mất 35 CNY, còn 2 CNY sau nấu, ăn, dọn và tải lại. Kiểm thử tích hợp Chromium desktop/375 px và WebKit Linux 375 px qua. [Hồ sơ](phases/j11/FRESH_FIRST_APARTMENT_MEAL.md). Tiếp theo đối chiếu toàn bộ bằng chứng nghiệm thu J11; không dùng kết quả giả lập để xác nhận máy thật.

## J11-B06: Khôi phục căn hộ ngoại tuyến

Sau khi hoàn thành bữa đầu, hai lần tải lại ngoại tuyến và một lần tải lại khi có mạng đều giữ đúng căn hộ, giờ 08:05 và ví 2 CNY. Chromium desktop và 375 px giả lập đạt; bằng chứng này không thay kiểm thử trên thiết bị thật. [Hồ sơ](phases/j11/APARTMENT_OFFLINE_RECOVERY.md).

## J11-B07: Gói xem và đối chiếu hai tuyến Bắc Kinh

Gói tĩnh đã vào được Studio và sân bay trên Chromium 375 px. Đã gửi bản quay liền mạch logistics và lễ tân cuối tuần; chưa đủ bằng chứng khôi phục giữa giao dịch. [Hồ sơ](phases/j11/ACCEPTANCE_REVIEW.md).

## J11-B08: Tải lại trước và sau khi trả tiền ở chợ

Giỏ chưa xác nhận không trừ tiền; người chơi chọn lại và thanh toán một lần, biên nhận 5 CNY giữ nguyên khi mở lại. Tiếp tục được tới căn hộ và qua hai lần mở ngoại tuyến. Chromium desktop và 375 px giả lập đạt 2/2. [Hồ sơ](phases/j11/INTERRUPTED_MARKET_CHECKOUT.md). Chưa nghiệm thu J11 hay mở K.

## J11-B10: Khôi phục sự kiện Tôn Mỹ khi đang làm thiệp

Từ hồ sơ mới có tiền công thật, hai lần tải lại giữa sự kiện vẫn giữ lời hẹn và thiệp. Chỉ trao một lần, không sửa ví hay dữ liệu học. Chromium desktop và 375 px giả lập đạt 2/2. [Hồ sơ](phases/j11/FRESH_BIRTHDAY_RECOVERY.md).

## J11-B09: Hai kỳ công trên cùng hồ sơ logistics

Từ hồ sơ mới, đi làm mười ca và lĩnh công qua hai kỳ. Đến ngày 15 ví có đúng 60 CNY, giữ bút toán tuần trước, không trả lặp khi tải lại. Chromium desktop và mobile 375 px trên bố trí chợ #446 đạt 2/2. [Hồ sơ](phases/j11/TWO_PAYROLL_WEEKS.md).

## J11-B11: Gia hạn căn hộ bằng tiền công

Một hồ sơ mới có 72 CNY sau 12 ca, thuê rồi gia hạn trên hai bút toán đúng 35 CNY mỗi kỳ. Vào ngày 31, kỳ mới còn hiệu lực, ví đúng 2 CNY. Kiểm thử trình duyệt 2/2 trên bố trí chợ #446. [Hồ sơ](phases/j11/EARNED_RENT_RENEWAL.md).

## Chợ Bắc Kinh · Người bán đứng sau quầy

Sáu quầy giữ nguyên ID. Ba quầy phía nam quay vào lối đi chung; người bán đứng phía sau về phía ngoài, điểm tương tác của khách ở phía lối đi. Giữ nguyên các bàn chức năng, bố trí Classic, túi đồ và nhiệm vụ. 21 kiểm thử Node theo phạm vi; bấm/chạm trực tiếp quầy gia vị trên desktop và mobile giả lập 375 px dẫn đến đúng bên khách. Bản thử gom cụm bàn/kho và bảng thao tác nổi chưa nằm trong thay đổi này.

## Chợ Bắc Kinh · Khu giao nhận

Xếp hai kiện kho và xe hàng theo cùng một hàng, dùng nền xanh nhạt để phân biệt khu giao nhận với lối mua hàng. Giữ nguyên chỗ cân và bàn đóng gói, không thay đổi cách tính tiền hoặc biên nhận. Build/TS và 22 kiểm thử Node theo phạm vi đạt, bốn ca Chromium desktop/375 px đạt, gồm lượt mua hai quả cà chua và 500 g gạo. Chưa di chuyển bàn dùng thử hay các điểm nhiệm vụ khác.

## Chợ Bắc Kinh · Tải lại ngoại tuyến sau đổi bố trí

Trên bản `5621c2e` (#452), Playwright Chromium desktop và cảm ứng giả lập 375 px qua 2/2: mở chợ, tải lại khi mất mạng bằng Service Worker, giữ nguyên vị trí/hồ sơ và xác minh đủ ba ảnh quầy quay vào lối giữa cùng ba ảnh người bán tương ứng. Ví Life và túi đồ Travel chưa có giao dịch không bị tự tạo. Bài kiểm thử không mô phỏng một lần mua hàng hoặc xác nhận iPhone thật; không đổi mã gameplay.

## Chợ Bắc Kinh · Phân biệt người bán và khách

Hai người đứng sạp quả theo mùa và sạp gia vị có hình 3/4 từ sau lưng mới, nét rõ, có tạp dề; không còn dùng hình người chơi đội mũ mang ba lô để thay cho người bán gia vị. Art nội bộ tạo lúc phát triển, WebP nền trong suốt, nén sẵn vào gói; không gọi AI khi chạy game. Giữ nguyên ID, chiều cao vẽ, điểm chân, chỗ đứng, điều hướng và cơ chế giao dịch. Kiểm thử ảnh offline theo đường dẫn tài nguyên đang dùng.

## J11 · Bảng thao tác gọn ở chợ và căn hộ

Người dùng đã duyệt bật mặc định cho chợ và căn hộ. Riêng bảng thực hành logistics khi bấm người bán/bàn đóng gói/cân và bảng thao tác nấu trong căn hộ xuất hiện ngay trong khung nhìn, không cần cờ thử giao diện. Ở màn hình hẹp bảng chọn phía trên hoặc dưới để không che giữa bản đồ; có thể đóng bằng nút hoặc Esc khi không có thao tác đang xử lý. Lễ tân, phần HUD chung, nhiệm vụ và dữ liệu lưu giữ nguyên. Không thêm quyền phát hành hoặc đánh dấu nghiệm thu thiết bị thật.

## J11 · Xác minh bảng mặc định và giao dịch mất mạng

Trên ứng dụng #457, 2/2 ca WebKit Linux 375 px kiểm tra bảng chợ và căn hộ; Chromium desktop/375 px xác minh giao dịch mua hai quả chuối mất mạng sau lúc xác nhận và trước khi ghi ví, chỉ trừ 4 CNY một lần qua hai lượt tải lại. [Hồ sơ J11](phases/j11/ACCEPTANCE_REVIEW.md). Chưa nghiệm thu trải nghiệm J11 hay thiết bị thật.

## J11 · Bố cục màn hình chơi mặc định trong Life

Theo yêu cầu bật mặc định, Life đưa nhiệm vụ sang trái, bản đồ nhỏ sang phải và dải Túi đồ / Nhật ký / Từ vựng / Ví / Menu xuống dưới. Dùng chung hình thức trên các khu Life, không cần tham số bật HUD. Giờ/lịch chi tiết và các điều hướng cũ vẫn dùng được bên dưới khu chơi; Menu mở tới đó. Bản đồ hiển thị mặt bằng và vị trí thật khi khu có dữ liệu. Túi và ví chỉ đọc dữ liệu hiện có, không tự mở ví, không chạm tiến độ Travel; London không hiển thị ví Bắc Kinh. Từ vựng dùng API theo khu vực/ngôn ngữ, có thông báo khi không tải được.

Kiểm thử trên Chromium desktop và giả lập cảm ứng 375 px: chợ (các bảng, đóng/Esc, tiêu điểm, đi tới Tôn Mỹ), khách sạn (mặt bằng và tiêu điểm), căn hộ (bếp, bàn ăn, tải lại, dọn; chế độ thường vẫn không bật tính năng thử). Một lượt tích hợp sớm lộ bấm sai vị trí sau khi thanh HUD xuất hiện. Bản sửa giữ chiều cao thanh ổn định ngay từ trước khi Phaser đo canvas, không nới điều kiện kiểm thử. Chưa nghiệm thu iPhone/Android vật lý hay phát hành; không đổi Travel, cờ gameplay, dữ liệu lưu hoặc hạ tầng.

## J11 · Mở rộng kiểm thử HUD sang ga và quán cà phê

Kiểm thử trên đúng gói `index-BVun2R_5.js`: 6/6 Chromium desktop/375 px ở ga tàu London, quán cà phê London và ga Đông Trực Môn; kiểm tra thêm xoay ngang 812 × 375 ở quán cà phê. Kiểm chứng bản đồ của từng nơi, menu, mã ngôn ngữ yêu cầu và ngăn dữ liệu ví Bắc Kinh xuất hiện ở London. Local static không có Worker nên phần từ vựng chỉ chứng minh đúng truy vấn/hiện trạng khi không tải được, không chứng minh dữ liệu API production. Tách biệt với 12 ca HUD, căn hộ và hai tuyến nghề; không đổi ứng dụng ở batch kiểm thử này.

## J11 · HUD nằm trong khung chơi trên mobile

Phản hồi tại Ga Đông Trực Môn: thẻ thông tin quốc gia/nhân vật chiếm phần đầu màn hình và khiến bảng nhiệm vụ/bản đồ tách khỏi khu chơi. Với mobile Life, bỏ thẻ đó; nhiệm vụ ở góc trái, bản đồ ở góc phải và thanh Túi đồ/Nhật ký/Từ vựng/Ví/Menu nằm bên trong mép dưới của cùng khung chơi. Khung dùng chiều cao nhìn thấy và chừa vùng an toàn. Bảng tàu mô phỏng gọn hơn, chuyển xuống phía dưới để trả tầm nhìn cho nhân vật, vẫn giữ cảnh báo không phải lịch tàu thật. Desktop, đồng hồ, hộp thoại, lối đi và dữ liệu lưu không đổi. Kiểm thử kiểm tra vị trí của ba cụm, độ rõ trên màn hình thấp và các tuyến chạm liên quan; giả lập không thay thiết bị thật.

### Kiểm thử Từ vựng HUD Life

Đông Trực Môn, tàu điện và cà phê London: 6/6 ca Chromium desktop/375 px trên Worker cục bộ, gồm mất mạng và tự khôi phục. [Bằng chứng chính xác theo bản chạy](phases/j11/ACCEPTANCE_REVIEW.md#hud-life--từ-vựng-worker-và-mất-mạng-2026-12-11).

### Đánh giá hai tuyến J11 trên HUD hiện hành

Hai lượt hồ sơ mới đạt tại 375 px. Sau khi xem bản quay phát hiện hai điểm còn vướng: chỉ dẫn trước khi vào chợ còn chung chung và đổi giờ vẫn cần cuộn xuống dưới khung chơi. [Xem hồ sơ J11](phases/j11/ACCEPTANCE_REVIEW.md#đánh-giá-lại-hai-tuyến-trên-hud-hiện-hành--2026-12-11).

### Chỉ đường ca logistics đầu tiên

HUD dùng tên ba cửa thật để chỉ đường từ khách sạn đến chợ cho đúng hồ sơ và ca làm. Chromium 10/10; WebKit Linux 3/3. [Hồ sơ kiểm thử](phases/j11/ACCEPTANCE_REVIEW.md#chỉ-đường-cho-ca-logistics-đầu-tiên--2026-12-11).

### Đồng hồ và lịch làm việc trong Menu Life

Cùng một đồng hồ, dùng các nút chờ ngay trong Menu mà không cuộn trang. 8 Chromium, 2 WebKit Linux, 19 Node đạt; không nghiệm thu máy thật. [Hồ sơ](phases/j11/ACCEPTANCE_REVIEW.md#đồng-hồ-và-lịch-làm-việc-ngay-trong-hud-life--2026-12-11).
