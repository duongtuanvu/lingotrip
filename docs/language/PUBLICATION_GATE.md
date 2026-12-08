# Publication Gate

Build và Worker dùng cùng cổng, không có admin endpoint cho phép xuất bản. Mọi candidate phải PUBLISHED, khóa digest đúng nội dung, đúng phiên bản validator, có nguồn theo trường và có chữ ký ECDSA P-256 từ reviewer thuộc registry đúng vai trò/locale. Lỗi MAJOR/CRITICAL chặn; UNKNOWN phải được reviewer có vai trò phù hợp xác nhận chính xác trường. Kiểm định lại khi hash đổi. Phủ định đã ký chặn xuất bản.

Manifest chọn lesson theo locale/scene, chỉ trả đúng các revision liên quan. Worker so khớp digest và trạng thái PUBLISHED trong D1, trả rỗng nếu mất bất cứ phụ thuộc nào. API no-store; mất mạng không dùng học liệu đã lưu như nguồn sự thật. Game offline vẫn hoạt động. Không có khóa reviewer thật, manifest rỗng, không có audio đã duyệt. Không mở tính năng ghi review/approve qua API.

Cần vận hành công cụ đăng ký reviewer công khai, luân chuyển khóa, cập nhật manifest và trạng thái D1 khi có dịch vụ biên tập được phê duyệt. Mọi private key không nằm trong repo.
