# H16 · Đối chiếu địa chỉ nhận hàng

**Đã nối luồng chơi Life ở chợ khu phố.**

- Trong ca logistics ở chợ Bắc Kinh, chỉ hồ sơ hoàn tất và được Tôn Mỹ duyệt phiếu H08 mới được mở việc. Sai tên người nhận, sai trạm hoặc sai quầy có giải thích riêng, không thay đổi trạng thái phiếu.
- Luồng: nhận phiếu của Tôn Mỹ tại `sun` → đọc nhãn giao tại `packing-station` → đứng cạnh xe hàng `market-delivery-cart` và đặt gói vào khu chờ → quay lại `sun` để xác nhận. Xác nhận là sẵn sàng bàn giao cho khâu vận chuyển, không phải gói đã đến địa chỉ người nhận.
- Xe hàng không đổi tính năng trong Travel. Trong Life, nút đặt gói xuất hiện khi đứng cạnh xe khi nhân vật ở trong bán kính 0,38 đơn vị quanh điểm đứng (19,65; 14,80), không bật tương tác trong Travel. Dùng tọa độ nhân vật trong Life, không truyền tọa độ mặc định của đích. A\* kiểm được lối đi từ điểm tiếp cận bàn đóng gói đến điểm đứng cạnh xe.
- Lưu một phiếu riêng, có thể tiếp tục ca sau. Không ghi tiền, kho hay Travel; không deploy.

## Kiểm thử

- Baseline `4c566a1` (#309). Build, TypeScript, lược đồ nội dung, gói offline, ESLint/Prettier theo phạm vi và 20/20 Node.
- 2/2 Chromium desktop và 375 px DPR3. Dựng H08 hợp lệ bằng các API nghiệp vụ rồi thực sự gặp Tôn Mỹ, đi tới bàn, thử sai người nhận/quầy/trạm, tải lại, đi tới đúng khu xe mới đặt được gói và về báo xác nhận. Kết quả không đổi ví, Travel hay phiếu H08.
- Bản thử phát hiện nút mở không nằm đúng bảng cũ và bảng trước còn mở khi đi tới vật thể tiếp theo. Bản cuối đặt nút trong bảng logistics và đóng cả bảng cũ khi rời phiếu kiểm địa chỉ. Không thử máy thật hay deploy production.
