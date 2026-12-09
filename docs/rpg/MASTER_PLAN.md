# LingoTrip — kế hoạch phát triển RPG

> **PAUSED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

> RPG tạm dừng để triển khai [UX00–UX09](../ux/MASTER_PLAN.md). Điểm nối: RPG06-B02, [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68), merge `f05c749d36f5f5505f68b046bfcf0d605719744a`. RPG06-B03 chưa triển khai, chỉ có nhánh. Không khởi động lại trước nghiệm thu UX.


LingoTrip là RPG du lịch, nơi ngoại ngữ giúp người chơi kết bạn, xử lý tình huống và giải bí mật. Tham khảo nhịp sinh hoạt, lựa chọn và thế giới phản hồi của các RPG khác, không sao chép tài sản, nhân vật, hội thoại hoặc bản đồ. Bắt đầu với Bắc Kinh và một lát cắt ở chợ; tiếp tục giữ tuyến London và dữ liệu của hai tuyến độc lập.

## Cam kết xuyên suốt

- Không gọi LLM, sinh nội dung, OCR hay dịch vụ AI bên ngoài trong gameplay; không yêu cầu khóa API. AI chỉ có thể hỗ trợ phát triển. Luật, nội dung đã biên soạn, máy trạng thái và hạt giống tái lập quyết định kết quả.
- Giữ React, TypeScript, Phaser, Workers, D1 và PWA. Gameplay local-first; không bật đồng bộ, AI, xã hội, R2 hay hạ tầng mới mặc định. Chơi được ngoại tuyến sau khi đã tải đủ dữ liệu và tài sản. Không làm mất save cũ.
- Nhịp chơi cân bằng giữa tò mò, thử thách và nghỉ. Không ngắt bài đánh giá, đối thoại quan trọng, chuyển cảnh hay thao tác cần trợ năng. Biến cố nên có phản hồi nhìn thấy trong cảnh; cách xử lý sai cần có đường sửa, không làm người học xấu hổ.
- Học bằng mục tiêu rõ ràng, có ngữ pháp, từ vựng, luyện tập, áp dụng, đánh giá và ôn lại. Không đoán trình độ chuẩn HSK/CEFR hoặc chấm phát âm/câu tự do nếu không có công cụ đáng tin cậy.
- Từ main mới nhất → nhánh mới → test local đạt → PR vào main → merge nếu không bị bảo vệ nhánh chặn → xác minh merge → bắt đầu batch sau. Không force push, bỏ qua bảo vệ nhánh, tự xóa nhánh hoặc tự deploy. Không cần hỏi duyệt mỗi batch thông thường. Ghi checkpoint nếu bị gián đoạn. Theo chỉ định ngày 08/12/2026, GitHub Actions không còn là điều kiện merge LingoTrip vì giới hạn billing; không tắt workflow và không vượt bảo vệ nhánh.

## Lát cắt tại chợ Bắc Kinh

Dùng engine thật và triển khai cùng RPG01–14. Học cách mua trái cây, số lượng và lượng từ. Người bán làm rơi táo, người chơi tìm đúng số táo đỏ; giải quyết nhầm túi, được nhớ việc đã giúp, sau đó nhận chìa khóa và tìm lá thư. Giải thư mở một nhánh truyện và kết thúc bằng thử thách mua sắm. Mục tiêu lát cắt: khoảng 6 NPC/30 vật thể, 10 cơ chế sự kiện, 20 mẫu nhiệm vụ, 100 biến thể kiểm chứng, 5 nhiệm vụ ẩn, 3 chuỗi sự kiện, một truyện rẽ nhánh và một thử thách thực hành; có bài học, đánh giá và ôn tập. Chưa mở rộng chỉ để đủ số lượng.

## Mục tiêu mở rộng sau khi lát cắt hoạt động

Giữ 10 khu chính Bắc Kinh, khoảng 50 NPC, 250+ vật tương tác, 80+ loại vật phẩm, 100+ hội thoại rẽ nhánh, 20+ tuyến nhiệm vụ, 20 cơ chế sự kiện, 100+ mẫu sự kiện và 1.000+ biến thể được xác minh; 30+ nhiệm vụ ẩn, 10 thử thách ngôn ngữ, một mùa truyện với 3–5 kết, 60–80 bài và 500–800 từ, ngân hàng 1.000+ câu đánh giá. Ưu tiên đa dạng thực chất, không đếm đổi màu, tên hay số lượng như cơ chế mới.

Phân bố NPC mục tiêu: sân bay 6, ga tàu 4, Đông Thành 6, Hutong 6, khách sạn 5, nhà hàng 5, chợ 6, cửa hàng tiện lợi 3, Bắc Hải 5, Cố Cung 4. Đây là mục tiêu thiết kế, không phải số đã hoàn thành.

Xem [lộ trình theo phụ thuộc](ROADMAP.md), [kiến trúc](ARCHITECTURE.md), [tiến độ](PROGRESS.md), [việc tiếp theo](NEXT_ACTION.md) và [kiểm thử](TEST_STRATEGY.md).
