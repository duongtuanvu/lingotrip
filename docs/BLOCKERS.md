# Blockers · ACTIVE

| Phân loại | Nội dung | Bước xử lý |
|---|---|---|
| BLOCKING_RELEASE | Chưa có iPhone Safari và Home Screen PWA offline, Android Chrome, VoiceOver, GPU/FPS và sức bền trên máy thật. | Giữ UNVERIFIED; hoàn tất checklist trên preview tin cậy trước production, không dùng WebKit Linux thay thế. |
| EXTERNAL_DEPENDENCY | MiniMax cần xác minh khả năng nạp skill, tài khoản, quota/key và chi phí thực tế. | Chỉ chạy thử có quyền và không phí; giữ thiết kế/pipeline trung lập tiếp tục. |
| WAITING_USER_APPROVAL | Gate 1/2/3, Production chưa duyệt. | Chỉ đợi ở bước phụ thuộc, không đợi ở các batch kỹ thuật thường lệ. |
| NON_BLOCKING | GitHub Actions bị billing limit theo người dùng báo. | Ghi trạng thái thật, test local, không vô hiệu workflow hay vượt bảo vệ nhánh. |

BLOCKING_DEVELOPMENT chỉ ghi khi một bước triển khai cụ thể không thể tiếp tục an toàn; không dùng làm trạng thái chung cho toàn dự án.
