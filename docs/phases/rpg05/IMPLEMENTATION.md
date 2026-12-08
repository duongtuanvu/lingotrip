# RPG05-B01 — Bốn archetype đầu tiên

- **Tìm và giao đồ thất lạc:** tiếp cận đúng điểm, nhận đúng instance, mang đúng vật tới đúng NPC. Chỉ cùng loại vật không đủ.
- **Mua đúng yêu cầu:** mặt hàng phải nằm trong nguồn quầy được khai báo, đúng người bán và đúng lượng. Nhặt vật không được tính là đã mua.
- **Hỏi và đi theo chỉ dẫn:** hội thoại đúng người và chuyển qua đích có cổng từ bản đồ nguồn. Chấp nhận đường đi hợp lệ, không bắt ép theo một cách diễn đạt.
- **Thử thách ngôn ngữ:** gặp người phù hợp, đúng câu hỏi và kết quả được xác minh, không tính đáp án có trợ giúp vào mục tiêu độc lập.

Compiler kiểm tra entity/cổng từ bản đồ, tìm đường tới điểm cần thao tác, scope hành trình, tài nguyên và trùng đồ thị mục tiêu. Mẫu tiếng Việt đầy đủ chủ ngữ, hành động, danh từ và đơn vị khi đếm. Seed chọn từ pool có scope, ưu tiên kỹ năng, lọc nhiệm vụ đã nhận thưởng; cùng input không đổi vì thứ tự nguồn. Tracker nhận sự kiện đúng thứ tự, không nhận event từ phiên khác hoặc snapshot sai điều kiện. Chỉ trả khóa xác nhận thưởng; không ghi ví nếu chưa đi qua giao dịch inventory.

Tài nguyên trong unit là fixture kiểm thử, không tuyên bố có thêm học liệu hoặc quest tự sinh trên game ở B01.
