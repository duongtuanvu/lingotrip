# Chợ Bắc Kinh · Khay trứng và tủ mát thịt

**Thiết kế, chưa tích hợp.** Kích thước dưới đây là đơn vị world của renderer 2.5D hiện tại, không phải CSS pixel. Thử clone dữ liệu runtime để dự trữ footprint; không thêm asset, ID hoặc SKU vào game chính.

## Bố trí

Nhìn theo chiều x của dãy sạp phía Bắc:

`dry-goods` → **khay trứng** → `aromatics` → **tủ mát thịt** → `flour-and-corn`

| ID đề xuất         | Tâm x, y    | Footprint [trái, phải] × [trên, dưới] | Điểm đứng   | Foot-point chiếu sang scene |
| ------------------ | ----------- | ------------------------------------- | ----------- | --------------------------- |
| `market-egg-tray`  | 10,15; 2,75 | [9,55; 10,75] × [2,47; 3,03]          | 10,15; 3,70 | 229,40; 283,80              |
| `market-meat-case` | 15,05; 2,72 | [14,33; 15,77] × [2,36; 3,08]         | 15,05; 3,67 | 382,23; 390,94              |

Mặt mở của đồ vật quay về lối đi (+y); lưng theo đúng đường vách phía Bắc, không xoay lệch khỏi trục sàn. Lối Bắc bắt đầu y=3,25, nên còn 0,22 / 0,17 đơn vị tới mép vật thể. Không chặn cửa, không lấn đường nối ở hai đầu và không di dời sạp/rổ cũ. Giữ wall/collision chính thức.

- **`/art/market-cartoon/market-egg-tray.webp`:** bàn/kệ gỗ sáng thấp bo góc, đế nhìn thấy tiếp đất. Trên kệ là khay giấy bột màu kem mở nắp, dạng 2×3 với sáu quả trứng nâu/ngà, đầu thuôn và bóng tiếp xúc riêng trong từng ô. Chừa vùng phân biệt đường khay và đáy trứng ở camera 375px. Có thể gắn nhãn nhỏ 鸡蛋 trên mép khay, nhưng người chơi phải nhận được bằng hình dáng ngay cả khi không đọc nhãn. Không vẽ bảng thông tin hoặc hộp đóng kín. Trong giai đoạn ngôn ngữ: 鸡蛋 jīdàn, trứng gà; 个 cho quả, 盒 nếu sau này bán theo hộp, không trộn lẫn.
- **`/art/market-cartoon/market-meat-case.webp`:** tủ mát ngang thấp, khung ngà + xanh lạnh khác rõ sạp gạo và khay trứng, đế phẳng, đường kính trong có vệt phản chiếu mảnh nhưng không che nội dung. Hai khay thực phẩm kín có hình ức gà màu hồng nhạt, màng bọc trong, nhãn ngắn 鸡胸肉 nếu triển khai đúng SKU thịt ức gà. Không vẽ thịt treo, máu hoặc dùng hình món đã nấu. Góc trên nhìn thấy đồ trong khay, tay nắm nhỏ, không biến tủ thành bảng học. Thịt sống cần cùng lúc có ảnh vật thể, nội dung vị trí và danh từ/đơn vị mua chắc chắn; tên món nhà hàng không đủ bằng chứng.
- Angles, z và hit: dùng phép chiếu `x=(x-y)×31`, `y=(x+y)×22`; không vẽ phối cảnh phẳng/sàn vào texture. Canh điểm gốc alpha với tâm đáy z=0, bóng chân theo footprint, phần trước có thứ tự che theo depth. Dự kiến trứng thấp cỡ 35–45 px, tủ cỡ 50–60 px trong scene trước zoom, điều chỉnh dựa trên ảnh gameplay thay vì tăng chiều cao làm che sạp bên cạnh. Texture WebP alpha tách rời, đăng ký `body-and-badge`; hiệu chỉnh origin đo từ asset thực, không đoán số pixel margin. Không thêm hit con trỏ cố định hoặc mesh tấm bảng phủ lên nhau.

## Xác minh hiện có và điều kiện trước khi dùng

`node --test life-food-garlic.test.ts` chạy từ thư mục này. Đã dựng clone `designMarketFloor` mặc định, thêm hai footprint dự trữ, kiểm tra không giao footprint cũ, giữ nguyên mọi approach cũ, cả hai điểm đứng vào được từ spawn, đi được tới rổ gia vị/cân/bàn đóng gói/Tôn Mỹ và ngang lối chính Bắc từ x=4,10 tới x=18,70 ở y=4,70. Không chỉnh nguồn world thật.

Chưa có file art hoặc test hit thật. Nếu triển khai, cần screenshot desktop và 375px, thử bấm thân khay/tủ (không chỉ badge), đi trước và sau để kiểm tra depth, thử qua lại cửa Hutong và lối đông, và khẳng định bản cổ điển/fallback không hiện vật thể vô hình có hit. Không tự đưa vào giỏ Life/G09 trước khi giao diện thật đạt.
