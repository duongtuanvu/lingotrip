# H08 · Xử lý phiếu giao bị lệch tại chợ Bắc Kinh

- Công việc tùy chọn cho hồ sơ logistics đã được bổ nhiệm ở H05 (có căn cứ từ sổ ví Life); nhận việc bằng cách gặp Tôn Mỹ, không tạo lương hoặc giao dịch mới.
- Phiếu giao số 17 ghi một túi đường trắng 500 g, nhãn cân hiện tại ghi 250 g. Tại bàn đóng gói, người chơi học cách yêu cầu bổ sung đường tới đúng khối lượng. Cho gửi sớm và đổi đường thành muối có giải thích khác nhau và không đổi trạng thái.
- Sau yêu cầu sửa, phiếu ở trạng thái tạm giữ. Tại cân của chợ, người chơi đọc 五百克, ghi 500 g và mới được trở lại báo Tôn Mỹ duyệt. Trạng thái sau duyệt là đã sửa đủ và có thể gửi; không tự duyệt khi chỉ học hoặc chọn câu đúng.
- Tiến độ dùng một bản ghi phiên bản 1 riêng và khóa Web Locks, không ghi phí mua hàng, số dư, dữ liệu Travel, Worker/D1. Từ chối thao tác sai địa điểm, sai giai đoạn, thao tác trùng và bản lưu lỗi.
- Node: 10 bài H04–H05/H08 qua; ESLint phạm vi qua. Ca Playwright H08 điều khiển tới đúng Tôn Mỹ, bàn, cân, chọn hai đáp án sai, sửa đúng, kiểm tra sai rồi đúng và tải lại trước khi trình phiếu cho Tôn Mỹ.
- Build/TypeScript/kiểm tra nội dung và Prettier phạm vi: PASS. Chromium desktop và 375 px: 2/2 PASS với cùng bản build, chạy nối tiếp. Lần chạy cùng các batch khác bị trình kết xuất tắt (GPU exit 9); chạy lại độc lập không đổi mã. Đây là trình duyệt local, không phải điện thoại thật; không deploy.
