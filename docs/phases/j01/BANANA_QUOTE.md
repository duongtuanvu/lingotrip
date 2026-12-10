# J01-B01A · Báo giá thử ở sạp trái cây

Phạm vi đầu tiên là một mặt hàng có thể nhận ra trên bản đồ chợ Bắc Kinh hiện hữu: **quả chuối**, `dining-banana` (香蕉, _xiāngjiāo_), trên sạp `fruit-crate`, với Tôn Mỹ (`sun`). Số lượng là số nguyên và luôn kèm đơn vị “quả”. Giá tác giả đặt trong game: 200 fen mỗi quả, không phải giá ngoài đời. Không dùng hình sạp để suy rộng sang táo hoặc mặt hàng chưa xuất hiện.

Báo giá được tính lại từ danh mục và mã giỏ có phiên bản, định danh số lượng và revision để chuẩn bị xác minh mua sau này. Từ chối sai khu/phiên chơi, giá, đơn vị, số lượng, dữ liệu ngoại lai, mã không chuẩn hoặc giỏ bị chỉnh sửa. Mã này **không phải biên nhận thanh toán**. Muốn có biên nhận phải đối chiếu giao dịch trừ đúng số tiền trên sổ ví Life. Bản này chưa thêm SKU vào túi, chưa tạo tồn kho, chưa trừ ví, chưa có UI checkout và không thay đổi cửa hàng nước G09 hoặc Travel.

Xem thêm [đối chiếu vật thể, đường đi và ngôn ngữ](CATALOG_MAP.md). Kiểm thử Node cho báo giá; kiểm tra màn hình chợ khi nối UI/thanh toán. Không triển khai production.

Kiểm tra theo phạm vi: 5 Node đạt; Playwright Chromium desktop và mobile mô phỏng 375 px 2/2 đạt khi chạm sạp trái cây, sạp rau củ, cân, bàn đóng gói và Tôn Mỹ trong bản chợ Life hiện có, không thay đổi ví. [Ảnh desktop](market-targets-desktop.webp), [ảnh 375 px](market-targets-mobile.webp). Hồi quy logistics H22 riêng cũng đạt 2/2; cả hai kết quả không phải phép kiểm tra thanh toán J01.

Phép kiểm tra chéo ngoài phạm vi `learning-inventory.test.ts` vẫn thấy 504 từ, trong khi bài kiểm tra lịch sử P2 cố định đúng 500. J01-B01A không sửa nguồn từ vựng hoặc bài kiểm tra đó. Chưa coi toàn bộ bộ test main là đạt.
