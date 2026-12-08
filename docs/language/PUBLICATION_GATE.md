# Phát hành học liệu trực tiếp

Language Quality Gate đã bỏ. Không yêu cầu reviewer, chữ ký, kết quả PASS, bằng chứng từng trường hoặc dữ liệu phê duyệt D1 mới hiển thị học liệu. Validator ngôn ngữ (gồm kiểm tra cấu trúc câu của PR #13) và registry nguồn chỉ phục vụ audit/biên tập, không chặn build/API.

`packages/language/bundled-content.ts` đưa 71 từ P2, ví dụ, điểm tương tác và bài sân bay learner-copy từ PR #13 vào bản phát hành. `release-candidates.json` là phần bổ sung do repo quản lý; không thêm ID trùng. Giữ ID từ vựng cũ và phiên bản pilot; không tự gán cấp HSK hoặc audio. Chín cảnh hội thoại nháp khác vẫn nằm ở kho soạn thảo.

Build và API chỉ kiểm tra cấu trúc revision, locale, ID/version, trạng thái phát hành và liên kết. Worker đọc bản phát hành cùng deployment, không yêu cầu row phê duyệt trong D1. Muốn thu hồi, bỏ revision và các liên kết phụ thuộc khỏi bản phát hành rồi deploy lại; D1 không còn thu hồi tức thời đối với học liệu đóng gói. API vẫn no-store; mất mạng vẫn khám phá được.

Kiểm tra nguồn, độ chính xác và quyền sử dụng khi biên tập; việc bỏ gate không xác nhận chất lượng ngôn ngữ. Không đưa nội dung nguồn ngoài có quyền chưa rõ vào bản phát hành.
