# Life Simulation RPG · thiết kế F–L

**Trạng thái: PLANNED — thiết kế, chưa triển khai runtime.** Điểm điều phối duy nhất là [docs/NEXT_ACTION.md](../NEXT_ACTION.md). Phase C–E chỉ sản xuất tài nguyên, thử nghiệm hình ảnh và thu thập bằng chứng. Không viết runtime Life trước khi hoàn tất các phase đồ họa và có phê duyệt tương ứng. Duyệt Art Direction, Gameplay Pilot, rollout toàn bộ, và deploy production là các quyết định riêng; xem [APPROVAL_GATES.md](../APPROVAL_GATES.md). Không tuyên bố UX đã đạt nghiệm thu thiết bị thật.

## Hiện trạng và điểm mở rộng

Đối chiếu GitHub `main` tại `c5f1510ff308e8998fe298d2f9cdaa1b71ae809e` (#201), cấu hình Wrangler và các module hiện hữu; cấu trúc dưới đây là đề xuất, không phải tính năng đã có.

| Hiện có | Cách tái sử dụng | Ranh giới |
| --- | --- | --- |
| `packages/core/experiences.ts`, `profile.ts`; `apps/web/src/experience-save.ts`, `save.ts` | Giữ hành trình Bắc Kinh/London, avatar, cài đặt trợ năng, vị trí/điểm đến và khôi phục theo geometry hiện tại. Dùng ID tham chiếu để liên kết hồ sơ Life tùy chọn. | Không âm thầm chuyển hồ sơ du lịch thành hồ sơ Life; không đổi World ID, NPC ID, Entity ID, Quest ID hay mã từ vựng cũ. |
| `packages/core/world.ts`, `runtime-entities.ts`; Phaser `scene.ts` và `world-art-registry.ts` | Dùng geometry và `canStand`/`route`/`interactionRoute` cho cửa, điểm chạm và đường đi. Thêm entity tham chiếu asset bằng ID. | Phaser trình bày, không sở hữu đồng hồ, kinh tế hoặc nhiệm vụ. Footprint va chạm thuộc world; hình ảnh và điểm neo thuộc registry. |
| `packages/core/npc-routine.ts`, `apps/web/src/market-npc-routine.ts` | Tái sử dụng lịch/đường đi nhân vật Lâm An làm cơ sở cho adapter lịch sinh hoạt. | Hiện là thử nghiệm trên một NPC với đồng hồ theo map, không phải lịch tuần hoặc mô phỏng liên khu. Không thay đồng hồ này trong C–E; nối lại từ RPG06-B02/#68 khi kế hoạch cho phép, không lặp batch. |
| `packages/core/game-events.ts`, `game-random.ts`, `world-events.ts`, `procedural-quests.ts` | Điều phối hoạt động bằng event đã có, kiểm tra điều kiện bằng rule, dùng seed để tái dựng biến thể và khôi phục nhiệm vụ. | Không tạo bus, RNG hoặc engine quest song song; không cho scene tự trao lương hoặc phần thưởng. |
| `packages/core/inventory.ts`, `inventory-owners.ts`; `apps/web/src/experience-inventory.ts` | Tái sử dụng mô hình chuyển quyền sở hữu vật phẩm, ID giao dịch và phát hiện thao tác đã áp dụng; mở rộng giao dịch tiền sau khi audit mô hình số hiện tại. | Inventory là ngữ cảnh sở hữu đồ/tiền, không giữ số dư thứ hai trong hồ sơ Life. Không tái sử dụng ví mẫu Bắc Kinh như số dư của một hồ sơ Life riêng. |
| `packages/language/conversation-registry.ts`, `grade.ts`, `practice.ts`, `quests.ts`; `apps/web/src/study.ts`, `review-save.ts` | Nhiệm vụ tham chiếu hội thoại, mục tiêu học và bằng chứng chấm có ID. Dùng cùng cơ chế ôn tập đã có. | Không biến tiến độ nghề nghiệp thành điểm SRS; không cho các đoạn thoại chưa xác minh vào game mặc định. |
| `apps/worker/src/index.ts`, `wrangler.jsonc`, PWA | Giữ API, D1, service worker và luồng local-first. | Đồng bộ thử nghiệm đang tắt. Wrangler không khai báo R2; không tạo hoặc giả định binding. Không MiniMax, khóa API hoặc AI ở runtime. |

## Mô hình trạng thái đề xuất

- **F — Hồ sơ Life:** một bản ghi có phiên bản theo ID hồ sơ, trỏ đến campus/country/experience thích hợp và các ID phiên bản của scenario. Ngoại hình gồm các ID asset tương thích (dáng, tóc, trang phục và phụ kiện); mặc định của hồ sơ du lịch vẫn giữ nguyên. Người chơi được bỏ qua hoặc quay lại mặc định, không bắt nhập quốc tịch hay thông tin thật.
- **G — Thời gian:** bắt đầu bằng phút trong game, nguyên và tăng tiến. Chỉ tiến khi hoàn thành hành động có chi phí thời gian hoặc chọn nghỉ/chờ; không tính thời gian ứng dụng bị đóng. Tách thời lượng chuyển động/animation khỏi đồng hồ lịch. Lịch làm việc và giờ mở cửa chỉ suy ra từ ngày/phút và phiên bản nội dung. Không phạt người học vì đọc, suy nghĩ hoặc dùng trợ năng.
- **G/H — Chuyển trạng thái:** hành động có ID ổn định, kiểm tra điều kiện trước khi ghi đồng hồ, vật phẩm/tiền, công việc và cột mốc. Lương khóa theo `hồ sơ + hợp đồng + lần trả lương`; tải lại hoặc bấm hai lần không thể nhận lương hai lần. Dùng số nguyên đơn vị tiền nhỏ nhất và kiểm tra biên; ví theo tiền tệ của scenario, không quy đổi chéo ở lát cắt đầu. Seed, cursor biến thể và phiên bản nội dung là một phần của snapshot; không dựa vào đồng hồ máy hoặc thứ tự render.
- **G — Lưu cục bộ:** tạo kho snapshot Life mới, theo scope hồ sơ/experience và không viết đè profile v1, lịch ôn du lịch, position/quest/inventory hiện có. Dùng một giao dịch lưu cục bộ cho trạng thái nghiệp vụ liên quan (đồng hồ, hợp đồng thuê, wallet/inventory, ca làm, action đã xử lý); tích hợp logic inventory nhưng không ghi cùng giao dịch vào hai kho. Giữ schema và reader theo phiên bản, kiểm tra ID/nội dung, giữ snapshot tốt cuối cùng nếu hỏng hoặc là phiên bản tương lai. Kiểm tra revision để ngăn hai tab ghi đè; nếu không lưu được, báo rõ và không diễn tiến phần không đảo ngược như nhận lương. Bằng chứng học có ID chống trùng; nếu đồng bộ sang kho ôn tập hiện có không nguyên tử, dùng pending intent bền vững, chỉ xử lý lại theo ID và xác nhận sau khi lưu thành công. Không ghi dữ liệu nhạy cảm vào analytics hoặc log.
- **H/I — Đề phòng khóa nhiệm vụ:** NPC có lịch/tuyến đã xác thực theo giờ, nhưng kịch bản chính phải có phương án hẹn lại, quầy/người thay thế hoặc đường đi hợp lệ. Tình huống học không ép người chơi tải lại để thắng. Nếu địa chỉ hoặc cổng thay đổi thì migration sử dụng alias và spawn hợp lệ; Quest ID và dữ liệu học không đổi.

Cùng snapshot đầu vào, seed, phiên bản nội dung và chuỗi hành động phải cho cùng snapshot nghiệp vụ kết quả, bất kể tốc độ render hay browser. Chụp lại snapshot tại các biên hoàn thành hành động, không ghi theo frame. Không đưa AI vào chấm câu mở hoặc tạo thoại; đáp án hợp lệ và phản hồi do người biên soạn chuẩn bị, gồm đơn vị đo, ngữ cảnh và các biến thể diễn đạt phù hợp.

## Lát cắt J đề xuất: người mới làm logistics tại Bắc Kinh

Đây là một lựa chọn nghề nghiệp, không phải cốt truyện bắt buộc. Dùng chuyến đến sân bay và đường Airport Express làm các mốc tái sử dụng nếu phù hợp. Người chơi có thể chọn khám phá trước, luyện lại hội thoại, hoặc nhận ca làm tiếp theo nếu chưa sẵn sàng.

1. **Đến nơi và tìm chỗ ở.** Tại sân bay đọc biển hành lý, hỏi đường đến ga. Về nơi ở qua cửa/portal thật, đọc thông tin thuê và hỏi giờ nhận phòng bằng hội thoại có lựa chọn. Có chỗ tạm miễn phí nếu chưa thuê ngay; không khóa nhiệm vụ vì thiếu tiền.
2. **Đi mua đồ và đi làm.** Xem số lượng/đơn giá tại cửa hàng, hỏi món phù hợp ngân sách. Tra giờ vào ca và tuyến metro; có thể tập ngoại tuyến bằng hội thoại đã đóng gói và đọc bản chữ khi không phát âm thanh.
3. **Ca đầu tiên.** Đồng nghiệp giao một kiện mẫu; đối chiếu địa chỉ, số kiện và hạn chót, xác nhận với đồng nghiệp, rồi bàn giao tại cửa đúng. Ứng dụng giữ ID kiện/nhãn và người nhận. Sai số lượng hoặc điểm đến được giải thích, cho đối chiếu và thử lại; không mất vật phẩm vĩnh viễn.
4. **Kết ca và quay lại.** Nhận lương đúng một lần, xem số dư, chọn mua món cần thiết hoặc tiết kiệm. Mở tình huống cuối tuần ở quán cà phê/công viên để luyện hẹn giờ và giới thiệu bản thân. Ôn từ đã gặp qua SRS, không buộc luyện trước khi được kết ca.
5. **Bằng chứng hoàn thành.** Một hồ sơ mới đi từ A đến Z và lưu/khôi phục giữa ca, sau nhận lương, trước hoạt động cuối tuần; cùng ID nhiệm vụ khi thay art. Một hồ sơ du lịch cũ vẫn mở, đi lại và ôn bình thường; chế độ học không yêu cầu đăng nhập hay kết nối AI. Việc bỏ lỡ ca không tạo ngõ cụt; NPC có phương án hỗ trợ.

Nội dung tiếng Trung của từng tình huống cần soạn và đối chiếu nguồn đáng tin cậy ở phase triển khai, với chủ ngữ, vị ngữ và danh từ/đơn vị rõ trong câu hướng dẫn tiếng Việt. Dùng text, câu nghe có bản chữ, và thao tác ngay trong không gian; không bắt buộc nghe âm thanh hoặc nhận diện giọng để tiến triển. Không khôi phục Language Quality Gate đã loại bỏ.

## Phase, phụ thuộc và bằng chứng

| Phase | Phụ thuộc chính | Kết quả cần chứng minh |
| --- | --- | --- |
| F · Tạo nhân vật | E3 và các gate đồ họa theo roadmap chính | Chọn hồ sơ/cấu hình hợp lệ trên desktop và mobile; tải lại giữ cấu hình; hồ sơ du lịch cũ vẫn mở. |
| G · Nền mô phỏng | F | Đồng hồ xác định, lịch tuần, nhà ở, ví/vật phẩm; chạy offline; thử biên sang ngày/tuần, hai tab, dữ liệu cũ/hỏng, thao tác lặp và A/B seed. |
| H · Nghề nghiệp | G, content package | Logistics trước; nhận ca, hội thoại có chuyên ngữ, xử lý sai sót, trả lương đúng một lần và chuyển ca được. Các nghề khác mở sau, không nhân bản engine. |
| I · Thế giới sống | G, cơ chế NPC/quest hiện có | NPC/tiệm phản ánh giờ, di chuyển đúng geometry, fallback không khóa nhiệm vụ; chỉ mô phỏng vùng cần thiết. |
| J · Trải nghiệm hoàn chỉnh | F–I | Ca chơi từ sân bay đến hoạt động cuối tuần, có ít nhất một lựa chọn thay đổi trình tự mà vẫn hoàn thành/lưu được; kiểm thử thực tế đường đi và học. |
| K · Nhiều nước | J | Thêm từng gói quốc gia có kiến trúc, công việc, văn hóa và tiếng riêng; tái sử dụng cơ chế, không đổi texture/ngôn ngữ rồi coi là đủ. |
| L · Tối ưu production | Hồ sơ ứng viên & production acceptance | Xuất báo cáo dung lượng/cache, CPU/GPU, FPS, tải lâu, mất mạng, trợ năng và thiết bị thật ở đúng commit. Còn thiếu dữ liệu thì báo UNVERIFIED; chỉ deploy khi user cho phép riêng. |

Để tránh tăng phạm vi, lát cắt đầu không cần đồng bộ nhiều thiết bị, mua bán bằng tiền thật, quản sinh tồn, thế giới online nhiều người, thời tiết ngẫu nhiên toàn cầu hay chuyển nền tảng game. Nghiên cứu thiết kế và phát hành production là hai việc khác nhau.
