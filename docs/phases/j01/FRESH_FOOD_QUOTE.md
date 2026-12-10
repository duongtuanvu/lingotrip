# J01-B03E · Báo giá trứng và thịt gà đóng khay

Báo giá phiên bản 4 chỉ áp dụng khi giỏ Life Bắc Kinh tại chợ có ít nhất một trong hai món mới. Giỏ cũ tiếp tục dùng đúng v1, v2 hoặc v3. Báo giá dùng số nguyên fen và gram; đây là giá và giả định **mô phỏng**, không phải giá thị trường.

| Vật thể trong cảnh | Hàng                    | Đơn vị mua         | Giá mô phỏng | Khối lượng                               |
| ------------------ | ----------------------- | ------------------ | ------------ | ---------------------------------------- |
| Khay trứng         | 鸡蛋 · jīdàn · trứng gà | quả (个)           | ¥1,00/quả    | 55 g/quả, giá trị mô phỏng để cân        |
| Tủ thịt tươi       | 鸡肉 · jīròu · thịt gà  | khay đóng sẵn (盒) | ¥12,00/khay  | 300 g tịnh mỗi khay, không chọn gram rời |

Ví dụ: **我想买两个鸡蛋。** (Wǒ xiǎng mǎi liǎng ge jīdàn.) Tôi muốn mua hai quả trứng gà. **我想买一盒鸡肉。** (Wǒ xiǎng mǎi yī hé jīròu.) Tôi muốn mua một khay thịt gà. Nguồn đối chiếu: [danh sách từ HSK](https://admin.chinesetest.cn/standardsAction.do?leves=&means=getStandardWordsList&pager.offset=3690&pinyin=&words=&words_type=), [mẫu HSK dùng 个 với 鸡蛋](https://m.chinesetest.cn/userfiles/file/HSK/level2/H21004.pdf#page=9), [mục từ 盒](https://dict.concised.moe.edu.tw/dictView.jsp?ID=19095&la=0&powerMode=0) và [chuẩn chính tả pinyin, mục 6.5.2](https://wsb.sjz.gov.cn/atm/7/20210601162434276.pdf#page=13).

Chưa nối giỏ mới vào giao diện hay ví. Không thay đổi bản mặc định, giao dịch mua nước G09, Worker/D1 hoặc production.

Kiểm thử cục bộ: typecheck, ESLint và Prettier theo phạm vi; 44 Node gồm sáu ca báo giá/từ vựng mới và các kiểm tra thực phẩm, khóa ví và biên nhận hiện có. Gồm thử báo giá sáu món, thay giá/khối lượng giả, ID sai phiên bản, và liên kết đơn vị với đúng vật thể.
