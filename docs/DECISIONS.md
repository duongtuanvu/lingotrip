# Quyết định · ACTIVE

- **D01** — Một nguồn điều phối: `docs/NEXT_ACTION.md`; các checkpoint cũ chỉ dùng để tra cứu.
- **D02** — Tách engineering khỏi production. Máy thật chưa chạy không chặn thiết kế/preview sau khi engineering đạt.
- **D03** — Giữ Phaser và 2.5D nhiều lớp; art mới ở môi trường độc lập trước. Không tái triển khai hệ thống đã có.
- **D04** — Chỉ dùng AI cho sản xuất asset, không gọi từ client, Worker hay gameplay; không thêm phí hoặc cấu hình bí mật khi chưa được phép.
- **D05** — Quest, nội dung học và save phải ổn định; không khôi phục Language Quality Gate chặn CI.
- **D06** — RPG giữ checkpoint #68 làm lịch sử; roadmap 00–L thay thế điều phối cũ. Runtime Life chưa được mở.

- **D07** — Chủ dự án bỏ Phase C (MiniMax) và chuyển sang D. Dùng Blender và asset tự tạo; không yêu cầu key, không kết nối API. Theo dõi B song song; gate đồ họa và phát hành vẫn giữ nguyên.

- **D08** — Chủ dự án bổ sung batch Phase D05/D06: Modern Chibi Art đi cùng Game-first UI/UX Redesign. Lab phải chứng minh shell không cuộn trang, HUD nổi, hội thoại nhập vai, thẻ học tại vật thể và học sâu tùy mở. Gate 1 duyệt cả art và UI/UX; Gate 2/3 và quyền production không đổi. Giữ engine, ID và dữ liệu; không dừng các batch art đang làm.
