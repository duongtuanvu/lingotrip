# J01 · Bản đồ đối chiếu danh mục thử ở Chợ Bắc Kinh

**Phạm vi:** khám phá độc lập, không thêm SKU/giá/tồn kho hoặc viết logic mua. Đối chiếu checkout dựa trên main `f27dc170c82210fc029423a3f81ed0170c227e0d` (#373). `node verify.mjs` xác minh dữ liệu gốc, vật thể có thể đứng tới, lộ trình nối tiếp, asset tồn tại và liên kết từ vựng.

## Ba mặt hàng nhìn thấy được trên sạp

| Sản phẩm     | Liên kết đã có trong nội dung                                                                                | Khối lượng / lượng từ                             | Câu mẫu có thể sử dụng                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Chuối        | `market/fruit-crate` → `dining-banana`: 香蕉, xiāngjiāo. Ảnh sạp có ba ngăn chuối, nho, cam.                 | 根 (gēn), tính theo quả chuối lẻ, không theo nải. | 我想买三根香蕉。 Wǒ xiǎng mǎi sān gēn xiāngjiāo. Tôi muốn mua ba quả chuối.         |
| Cà chua      | `market/vegetable-crate` → `dining-tomato`: 西红柿, xīhóngshì. Ảnh có cà chua, khoai tây, cà rốt.            | 个 (gè), tính theo quả.                           | 我想买四个西红柿。 Wǒ xiǎng mǎi sì gè xīhóngshì. Tôi muốn mua bốn quả cà chua.      |
| Gạo chưa nấu | `market/dry-goods` → `daily-uncooked-rice`: 大米, dàmǐ. Ảnh có bao gạo mở miệng; không dùng hình cơm đã nấu. | 公斤 (gōngjīn) là ki-lô-gam; 2 kg = 2.000 g.      | 我想买两公斤大米。 Wǒ xiǎng mǎi liǎng gōngjīn dàmǐ. Tôi muốn mua hai ki-lô-gam gạo. |

Nguồn câu có sẵn: `content/learning/dining-phrases.json` và `content/learning/daily-phrases.json`; chuỗi pinyin của **câu** được bổ sung trong bản đồ khám phá này. `packages/language/market-order-catalog.ts` xác thực các từ thuộc đúng sạp, nhưng chỉ mô tả câu đố nhãn của đơn đóng gói, không phải danh mục kinh doanh. Không tái sử dụng số lượng câu mẫu như định mức hoặc yêu cầu duy nhất khi mua.

### Văn bản tác vụ gợi ý (mới, chưa nối giao diện)

- Chọn: “Bạn hãy đến sạp trái cây, chọn ba quả chuối rồi thêm chuối vào giỏ.” / “Bạn hãy đến sạp rau củ, chọn bốn quả cà chua rồi thêm cà chua vào giỏ.”
- Cân: “Bạn hãy mang gạo đã chọn đến cân ở quầy tính tiền để kiểm tra đủ hai ki-lô-gam.”
- Đóng gói: “Bạn hãy mang các món trong giỏ đến bàn đóng gói. Hãy kiểm tra tên và số lượng từng món trước khi đóng gói.”
- Xác nhận: “Bạn hãy gặp Tôn Mỹ để xem tổng tiền. Ví Life chỉ bị trừ tiền sau khi bạn xác nhận thanh toán.”

Có thể để người học lựa chọn đơn vị và số lượng khác được mô phỏng; đừng chấm sai cách diễn đạt tự nhiên hợp lệ chỉ vì khác câu mẫu.

## Điểm tương tác có thật ở bản layered mặc định

| ID                | Nhãn có sẵn            | Tâm thế giới (x, y) | Điểm đứng tương tác (x, y) | Asset đã đăng ký                           |
| ----------------- | ---------------------- | ------------------- | -------------------------- | ------------------------------------------ |
| `fruit-crate`     | Sạp trái cây           | (6,75; 8,25)        | (6,75; 9,20)               | `/art/market/fruit-crate-v1.webp`          |
| `vegetable-crate` | Sạp rau củ             | (11,75; 8,25)       | (11,75; 9,20)              | `/art/market/vegetable-crate-v1.webp`      |
| `dry-goods`       | Sạp gạo, muối và đường | (7,75; 2,75)        | (7,75; 3,70)               | `/art/market/dry-goods-v1.webp`            |
| `market-scale`    | Cân ở quầy tính tiền   | (13,75; 12,75)      | (13,75; 13,70)             | `/art/market-cartoon/market-scale.webp`    |
| `packing-station` | Bàn đóng gói           | (17,25; 12,75)      | (17,25; 13,70)             | `/art/market-cartoon/packing-station.webp` |
| `sun`             | Tôn Mỹ                 | (8,30; 7,15)        | (8,30; 8,10)               | `/art/chibi/market-fruit-vendor-v1.webp`   |

Nguồn: `content/worlds/beijing/market.json` chứa ID/nhãn, `apps/web/src/market-floor-plan.ts` quyết định tâm và footprint của bản mặc định, `market-navigation.ts` chọn điểm đứng có đường. `world-art-registry.ts` chứa raster sạp; `market-cartoon.ts` định nghĩa cân và bàn đóng gói. Đã kiểm tra trực quan ba raster sạp, và script xác nhận cả ba sạp, cân, bàn có asset loại `body-and-badge`. Đường xác minh: lối vào → trái cây → rau củ → đồ khô → cân → đóng gói → Tôn Mỹ.

`scene.ts` dùng bounds của sprite, footprint, layer depth và badge của entity đã có; `world-hit.ts` ưu tiên hit thân có alpha khi badge ở xa hơn 9 đơn vị của cảnh (halo lớn hơn cho touch). Không thêm vùng bấm tọa độ màn hình cố định. Điểm đứng phải lấy từ world runtime, không từ tâm sprite hay footprint. Hiện ảnh sạp là **một target cho cả sạp**, không phải mỗi quả một target; chọn ba mặt hàng bằng menu ngắn ngay tại sạp không đòi hỏi giả lập ba sprite riêng. Scale và bàn đã là target độc lập. Pitch, x/y camera, zoom và chiều cao sprite có thể làm điểm chạm khác với foot-point; kiểm thử browser desktop/375px phải chạm vật thể thật hoặc badge đã xuất từ scene, rồi xác nhận nhân vật đi tới đúng điểm.

## Chưa dùng được cho J01 nếu không bổ sung

- Chưa có giá, số tồn, SKU trong inventory hoặc gross/net weight cho ba sản phẩm nói trên. Không dùng `dining-banana` làm product ID nếu chưa có ánh xạ versioned; đó là ID ngôn ngữ. Số gam của quả lẻ không phải hằng số ngoài đời; nếu mô phỏng cân chuối/cà chua, khai báo chính sách dữ liệu theo SKU hoặc chỉ dùng cân cho hàng theo gram. Gạo nên có một đơn vị tồn/trừ chuẩn; 2 kg ở câu mẫu không có nghĩa luôn bán sẵn gói 2 kg.
- `apps/web/src/market-shop.ts` định nghĩa táo có 8 quả ban đầu và giá mô phỏng 200 fen/quả; `market-order.ts` tính mẫu 210 g/quả, 1–5 quả. Đây là luồng **Travel** trong `main.tsx`, không phải báo giá/chính sách Life. Từ “quả táo” thuộc `market/produce-sign`; ảnh ở `fruit-crate` **không có táo**. Không tái dùng mã biên nhận, ví, quota hành lý Travel. `packages/language/market-weight.ts` có bài cân táo 750 → 500 g; không áp sang ba mặt hàng trên.
- Chưa kiểm chứng quầy thịt/trứng hoặc tài sản tương tác riêng của từng món. Muối/đường cùng `dry-goods` có từ vựng nhưng chưa có SKU/giá. Nước đã có luồng Life G09 và phải giữ nguyên; không nhập hai lần vào giỏ hoặc trong ledger.
- Tài liệu này chưa xác nhận thao tác mua, chuyển tồn, thanh toán hoặc độ chính xác pixel của hitbox qua browser. Những điều đó thuộc batch tích hợp. Giữ Travel và luồng I07/I10 của cùng Tôn Mỹ, cân và bàn đóng gói; thêm menu mua tách biệt thay vì chiếm hành động đang tồn tại.

J01-B01A thêm [giá mô phỏng theo quả cho chuối](BANANA_QUOTE.md) sau checkpoint trên; đó là báo giá thử, chưa phải giá đã bán hoặc giao dịch.
