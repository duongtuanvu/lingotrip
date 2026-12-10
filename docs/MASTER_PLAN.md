# Master Plan LingoTrip · ACTIVE

LingoTrip là **Life Simulation RPG & Language Learning**. Người chơi tự chọn ngoại hình, quốc gia, nghề, hoàn cảnh và mục tiêu sống. Ví dụ: một người Việt đến Bắc Kinh làm logistics, tìm nhà, đi tàu, nhận ca, trao đổi với đồng nghiệp và xây dựng quan hệ. Đây là một hành trình mẫu, không phải tuyến bắt buộc. Thử thách giao tiếp có hậu quả dễ hiểu và cho phép sửa sai; không dùng quá nhiều chỉ số sinh tồn.

## Kiến trúc và nguyên tắc

Giữ React/TypeScript, Phaser 2.5D nhiều lớp và một hệ tọa độ; hình học chi phối di chuyển, va chạm, điểm tương tác, che khuất và camera. Tái sử dụng world/registry, quest, event, NPC, inventory, conversation, learning, SRS, profile/save; giữ ID và làm migration rõ ràng nếu buộc đổi schema. Giữ Cloudflare Worker/D1/PWA, local-first; không giả định có R2. Phase C (MiniMax) đã bỏ theo quyết định của chủ dự án. Phase D dùng Blender và asset gốc, không yêu cầu API key hoặc gọi dịch vụ lúc chơi. Không đổi engine tự động.

Đồ họa Modern Soft Chibi cho nhân vật trưởng thành, đô thị thế kỷ 20–21, đồ vật nhận dạng được, chân và nội thất bám sàn, ánh sáng và bóng tiếp xúc đồng nhất. Thử độc lập trước; giữ gameplay mặc định. Nội dung học phải tự nhiên, đủ ngữ cảnh/chủ-vị/danh từ/đơn vị khi cần; không khôi phục Language Quality Gate chặn CI.

## Phase D — Modern Chibi Art + Game-first UI/UX Redesign

D00–D04 tiếp tục theo Art Bible, D05 thiết kế game-first shell/HUD theo viewport và D06 thiết kế hội thoại nhập vai, thẻ học tại đồ vật và học sâu theo yêu cầu. Cả hai chỉ làm trong Lab độc lập, giữ engine học/gameplay và dữ liệu hiện có. Xem [phạm vi và nghiệm thu D05/D06](art/GAME_FIRST_UX.md). Gate 1 phải duyệt cả art lẫn UI/UX, Gate 2 pilot thật và Gate 3 rollout vẫn tách biệt.

## Phase I/J — Thế giới sống và vòng đời hoàn chỉnh

Sau phạm vi nghề H, Phase I phải đồng bộ đồng hồ, ca làm, NPC tự sinh hoạt/di chuyển/làm việc/trò chuyện, giờ địa điểm, quan hệ, lời mời, thời tiết và sự kiện theo ngữ cảnh. Phase J hoàn thiện mua thực phẩm, nấu ăn, sinh hoạt tại nhà, ăn uống/gặp gỡ, thể thao, điện thoại, gia đình, kinh tế định kỳ và cốt truyện theo mục tiêu. Người chơi tự chọn cách sống, không phải chuỗi quiz hoặc bắt buộc một nghề. Không thêm AI runtime, engine hay API trả phí; dùng chung đồng hồ/ví/event/save và map hiện có, thêm map khi thiếu. Xem [I01–I12](phases/i/LIVING_WORLD.md) và [J01–J11](phases/j/LIFE_JOURNEY.md). Nghiệm thu I12/J11 bằng vòng chơi tích hợp và ảnh/video browser thật, không coi số PR/test là chất lượng sản phẩm. Giữ phê duyệt đồ họa và production riêng.

## Điều phối

[Roadmap](ROADMAP.md) định nghĩa phạm vi và nghiệm thu. [Progress](PROGRESS.md) ghi bằng chứng theo SHA. [Next action](NEXT_ACTION.md) là **nguồn duy nhất chọn batch tiếp theo**. [Gates](APPROVAL_GATES.md) và [blockers](BLOCKERS.md) phân biệt quyền triển khai, phát hành và trở ngại môi trường. [Decisions](DECISIONS.md) lưu các quyết định. Tài liệu dưới thư mục chuyên môn là tham chiếu; giữ lịch sử và không làm lại batch đã merge.

Mỗi batch dùng nhánh từ main mới nhất, test đúng phạm vi, commit/push/PR vào main, merge khi test local qua và GitHub cho phép. Không bỏ/bypass CI; billing không phải kết quả PASS. Chỉ chạy full regression trên RC kỹ thuật đã chốt, không chạy lại vì thay đổi tài liệu. Không tự deploy production hoặc tạo tài nguyên trả phí. Giữ tối đa năm luồng độc lập nếu có việc thật, không chạy trùng hoặc sửa đè batch đang mở.

Mỗi batch có một ô trong [checklist Roadmap](ROADMAP.md#phase-e3-checklist-batch). Sau khi xác nhận merge, đánh dấu ô đã xong và cập nhật SHA, kiểm thử và việc kế tiếp trong Progress/Next Action. Không dùng trạng thái merge thay cho nghiệm thu production.

Cartoon v4 và các thao tác E3 đã duyệt là mặc định trên link thường. Original/Classic giữ làm đường lui chủ động; không yêu cầu người chơi nhập cờ preview, và không biến ví/đồ vật vốn chỉ mô phỏng thành tính năng thực ngoài trò chơi.
