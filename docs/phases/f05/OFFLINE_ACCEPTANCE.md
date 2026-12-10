# F05: Khôi phục trang phục khi mở lại Life ngoại tuyến

Test dùng bản build sản phẩm (`index-SnK6znDE.js`, trùng gói đã xác nhận trên web sau #274). Tạo một nhân vật London, chọn tóc xõa và trang phục công sở, lưu rồi vào khu đi thử. Sau khi worker kiểm soát trang, ngắt truy cập origin, tải lại, xác nhận London và đúng trang phục, rồi đọc WebP từ cache. Trên Chromium dùng offline của trình duyệt; trên WebKit Linux đóng origin thật của test và xác minh kết nối bị từ chối. Không thay Service Worker, sprite hoặc hồ sơ thật.

- Build/TypeScript; ESLint/Prettier theo phạm vi: đạt.
- Chromium 375 px: 3/3; WebKit Linux 375 px: 3/3 với test trên. Hai ca Service Worker hiện hữu vẫn được kiểm tra.
- WebKit Linux báo lỗi nội bộ khi dùng chế độ mô phỏng offline của Playwright trong lượt thử trực tiếp. Test dùng ngắt origin tiếp tục kiểm tra yêu cầu cache, không bỏ qua pha tải lại.
- Không thử iPhone thật, không ghi CI hoặc production acceptance là đạt.
