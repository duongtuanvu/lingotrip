# H03 · Đơn đường trắng có bước cân

Ca mới thứ hai của nhân vật logistics là một túi đường trắng. Tôn Mỹ yêu cầu đúng **500 g**: chọn nhãn **白糖** tại Bàn đóng gói, nhìn thấy gói mang theo, dùng **Cân của chợ** để chọn đúng số gam, rồi quay lại bàn giao. Chọn nhầm nhãn hoặc khối lượng sẽ có giải thích và có thể sửa. Bước cân là một vị trí và điều kiện riêng, không phải chỉ đổi màu hay chữ.

Ca mới luân phiên theo số ngày trong game. Bản lưu cũ không có trường loại hàng vẫn là đơn muối, kể cả nếu trước đây đã nhận ca trong ngày chẵn. Giữ bản lưu phiên bản 1 và vùng Life Bắc Kinh. Lượt đường chỉ xong khi đã cân đúng. Tải lại sau khi cân vẫn mang đúng gói; không cấp tiền hoặc thay đổi bản Travel.

500 g là yêu cầu của tình huống học trong game; UI chọn số đo, chưa có mô phỏng cân vật lý theo lực.

Build, TypeScript, nội dung, ESLint và 18 Node đạt. Chromium: 6 ca hồi quy desktop/375 đạt; hai ca đơn đường đạt khi chạy lại trên đúng build với bộ chọn nút đóng chính xác. Lượt đầu mobile định vị nhầm giữa hai nút có chữ “đóng” khi giao diện đang lưu; đã dùng tên nút chính xác và chờ hiện bước kế tiếp, không bỏ kiểm tra. WebKit Linux 375: ca đường trắng từ NPC qua bàn/cân rồi bàn giao đạt. Không kiểm thiết bị thật hoặc production.
