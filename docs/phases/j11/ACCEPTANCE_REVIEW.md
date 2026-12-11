# J11-B07 · Hồ sơ xem và đối chiếu nghiệm thu

| Tiêu chí                              | Bằng chứng                                                                                                                                                                                                                                                                              | Phần chưa chứng minh                                                                                                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hồ sơ thật, nhiều ngày và qua kỳ công | B01/B03/B05: logistics bắt đầu từ Studio, bảy ca thật, ngày 9, tiền thu chi đúng và trả công không lặp. B02/B04: lễ tân nhận tiền, đặt khách sạn, ngủ qua đêm rồi ra công viên thứ Bảy.                                                                                                 | B09 chứng minh hai kỳ công; B11 chứng minh gia hạn trên cùng hồ sơ đến sáng ngày 31.                                                                                             |
| Nghỉ cuối tuần, lựa chọn, NPC         | B04: đóng lời mời, quay lại, trả một lượt cầu rồi tự kết thúc; ví và đồng hồ không đổi vì lựa chọn.                                                                                                                                                                                     | B04 không chứng minh tất cả nhánh đổi lịch.                                                                                                                                                     |
| Từ chợ tới căn hộ, sinh hoạt và lưu   | B05: mua từ quầy, cửa chợ → Hutong → Đông Thành → căn hộ; nhận nhà, nấu, ăn, dọn, tải lại. B06: hai lượt tải lại ngoại tuyến, một lượt online, dữ liệu ví/nghề/giờ/vị trí/hồ sơ và hai ví Travel giữ nguyên theo byte.                                                                  | B08 tải lại trước và sau khi xác nhận mua; giỏ chưa trả được chọn lại, ví/biên nhận không lặp. Kiểm thử bổ sung bên dưới ngắt mạng giữa lúc xác nhận và ghi ví; dùng giỏ chuối thử, không phải toàn tuyến B05.                                                      |
| Gói chạy và video                     | Gói static tại mốc #441 đã khởi động từ Studio và vào bản đồ trên 375 px. Video liên tục của tuyến logistics là bản quay thử Chromium; ảnh riêng cho trạng thái sau khi offline thành công.                                                                                             | Đã quay thêm tuyến lễ tân thứ Bảy trên bản chạy hiện tại (Chromium 375 px, 1/1). Cả hai tệp là gameplay ghi liền mạch, không có tiếng. Trạng thái ổn định sau tải lại có trong ảnh và kiểm thử. |
| Đánh giá trải nghiệm                  | Quay 375 px cho thấy có thể nhận ra đồ vật, quầy và nhân vật ở chợ; luồng làm việc và sinh hoạt có vị trí riêng. Bản quay #441 phải cuộn qua phần thông tin. #457 bật bảng thao tác gọn ở chợ và căn hộ; video #441 không thể hiện hai thay đổi này. | Chưa chốt trải nghiệm, đặc biệt tương tác trên điện thoại thật, nhịp chuyển cảnh và đọc hội thoại trong các đoạn người chơi tự làm.                                                             |

## Bản chơi thử và quyết định

- Mốc source của gói: `95b49c08f51a6a4eb5b8c62559b7b88568e28ef6` (#441). Nó dùng bundle `index-8JGzU4Su.js` như #440; #441 và #442 chỉ thay kiểm thử/tài liệu. Gói đã mở từ Studio đến sân bay tại 375 px bằng máy chủ tĩnh local. Bản chơi và hai video đã gửi riêng; không tạo thêm link công khai.
- Cả hai video quay lần chơi tự động từ hồ sơ mới bằng Chromium giả lập 375 px. Tuyến logistics ~6:14, tuyến lễ tân ~1:58; các bản ghi có thời gian chờ, không cắt ghép thành kết quả giả. Xem trạng thái ổn định bằng ảnh [căn hộ ngoại tuyến](APARTMENT_OFFLINE_RECOVERY.md) và [hoạt động cuối tuần](HOSPITALITY_WEEKEND.md).
- Kiểm thử B06 cũng qua lại trên đúng bundle `index-8JGzU4Su.js` ở desktop và 375 px (2/2); không thay bằng chứng WebKit trực tuyến của B05.
- Chưa mở Phase K. [B08](INTERRUPTED_MARKET_CHECKOUT.md) xác minh không tính tiền hai lần trong lượt mua bị ngắt; B01 đã thử tải lại giữa ca; bước kế tiếp kiểm chứng hai kỳ công liên tiếp bằng cùng hồ sơ. Không coi gói local hoặc video là nghiệm thu trải nghiệm người chơi hay production. Chưa xác minh thiết bị thật.

- [B10](FRESH_BIRTHDAY_RECOVERY.md) chạy sự kiện sinh nhật giữa hành trình logistics không dựng dữ liệu: tải lại lúc nhận lời, lúc có thiệp và sau khi trao. Những lựa chọn và trạng thái tiền công/nghề giữ nguyên, không trao lặp.

- [B09](TWO_PAYROLL_WEEKS.md) đã đi qua hai kỳ công liên tiếp đến ngày 15 trên cùng hồ sơ mới và không trả lặp. Chưa thay bằng chứng tích hợp tới ngày gia hạn căn hộ.

- [B11](EARNED_RENT_RENEWAL.md) đã chơi tiếp từ hồ sơ mới qua mốc 12:00 ngày 30 đến sáng ngày 31; hai kỳ thuê tính đúng, không trừ thêm khi đổi kỳ. Không thay cho đánh giá trải nghiệm hoặc máy thật.

## Đối chiếu chợ bản hiện hành với bản quay #441

- Đã so sánh `index-8JGzU4Su.js` (#441) với `index-BD8HM0UN.js` (bố trí #446; runtime không đổi tới #448, `a5956ae`). Dùng cùng cảnh Life, góc camera và hồ sơ thử; Chromium 1280 × 800 và giả lập chạm 375 × 812. Không đổi CSS. Hồ sơ dựng để đối chiếu hình và kiểm tra một thao tác, không thay bằng chứng hành trình từ hồ sơ mới ở B09/B11.
- Bố trí hiện tại có sáu quầy và người bán dễ nhận biết hơn. Ở cả hai cỡ màn hình, bấm/chạm Tôn Mỹ trực tiếp trên bản đồ mở đúng nhiệm vụ. Sau khi nhận, chỉ dẫn ghi rõ cần tới bàn đóng gói để chọn nhãn tiếng Trung cho **một túi muối**.
- Điểm cản trở còn tái hiện: bảng nhiệm vụ xuất hiện dưới bản đồ, ngoài vùng nhìn thấy ở cả hai cỡ màn hình lúc mở. Nhân vật không tự làm nhiệm vụ thay người chơi; người chơi phải cuộn xuống để bấm nhận rồi quay lại bản đồ. Giao diện HUD nổi chưa được tích hợp. Không coi bản chỉnh bố trí chợ chưa merge là bằng chứng của main.
- Chưa nghiệm thu trải nghiệm hoặc phát hành. Hạng mục tiếp theo: đánh giá bảng tương tác đọc được mà không phải rời bản đồ, rồi đối chiếu nhịp chơi ở căn hộ và tuyến lễ tân. Không lặp các test tiền công/gia hạn đã đạt chỉ để xác minh chỉnh sửa tài liệu.

## Đối chiếu căn hộ và lễ tân

Trên `ac5edb2` (cùng runtime `index-BD8HM0UN.js`), 6/6 ca Chromium 1280 × 720 và giả lập chạm 375 × 812 đạt. Chạy tuyến lễ tân từ hồ sơ mới qua hội thoại, nhận lương một lần, đặt phòng, nghỉ và khôi phục khi mất mạng; kiểm tra căn hộ với hồ sơ đã có hợp đồng và nguyên liệu, đi qua sơ chế, nấu, bày món, ăn, dọn và tải lại, kèm hai ca bảo toàn chế độ thường không bật thẻ nấu ăn. Các ca căn hộ không thay cho bằng chứng chơi từ hồ sơ mới ở B05. Quan sát ảnh chụp trước khi thao tác với bảng, không sửa CSS.

- **Căn hộ:** chạm bếp mở đúng công thức có tiếng Trung, pinyin và lời hướng dẫn rõ số lượng; bảng bắt đầu ở y ≈ 732 trên viewport cao 720 và y ≈ 824 trên viewport cao 812. Người chơi phải cuộn để thấy và bấm sơ chế. Lặp lại cùng kiểu vướng ở bảng nhiệm vụ chợ.
- **Lễ tân:** hộp thoại Vương Lệ xuất hiện ngay trong tầm nhìn ở cả hai kích cỡ (375 px: y ≈ 513–812), thấy nút nhận ca và bối cảnh trước khi mở bài. Không thấy tràn ngang ở hai cảnh. Đây là điểm đối chứng; không cần thay luồng lễ tân hiện tại.
- Đề xuất bản thử độc lập để đưa thao tác ngắn của chợ và căn hộ vào vùng nhìn thấy, giữ bản đồ đọc được và giữ nguyên trạng thái/biên nhận. Kiểm tra mở, đọc, xác nhận, đóng và trở lại điều khiển ở 375 px lẫn desktop. Không gộp bản chỉnh quầy hoặc thay HUD mặc định. Chưa nghiệm thu J11, thiết bị thật hay production.

## Tuyến chợ → căn hộ sau đổi hướng quầy và khu giao nhận (#452)

- Gói `index-Bf90oWlC.js` tại `5621c2e`; Chromium giả lập cảm ứng 375 × 812, 1/1 hành trình từ hồ sơ mới, 3,9 phút. Bảy ca logistics thu đúng 42 CNY; tải lại trước lúc xác nhận không tự trừ tiền. Mua hai quả cà chua và hai quả trứng gà đúng 5 CNY một lần; đi qua cửa chợ, Hutong và Đông Thành. Thuê nhà 35 CNY, nấu/ăn/dọn bữa đầu, ví còn 2 CNY; hai lượt tải lại ngoại tuyến và một lượt trở lại mạng không đổi hồ sơ, tiền, vị trí, tiến độ hoặc túi Travel.
- [#453](https://github.com/duongtuanvu/lingotrip/pull/453) thêm `j11-market-offline-art.spec.ts`: Chromium desktop và 375 px qua 2/2 trên cùng gói, sáu ảnh quầy/người bán được đọc khi mất mạng, hồ sơ giữ nguyên. WebKit WPE Linux 375 px qua bài kiểm tra riêng với máy chủ thực sự tắt (cùng sáu ảnh và hồ sơ). Lượt chạy toàn tuyến bằng WebKit mặc định không khởi động vì thư viện GTK thiếu; một lượt tuyến ngắn bằng WPE đóng trình duyệt trước khi xong. Không coi kiểm tra tải lại chợ là đã hoàn tất tuyến WebKit hay thử trên iPhone thật.
- Không đổi gameplay/HUD. Bản thử bảng thao tác nổi cho chợ/căn hộ vẫn tách riêng; chưa nghiệm thu trải nghiệm J11, chưa mở K, chưa phát hành.

## Kiểm tra lại WebKit và khả năng đọc ở màn hình hẹp

- Chạy riêng WebKit WPE Linux (giả lập cảm ứng 375 × 812) trên đúng gói `index-Bf90oWlC.js`: [ca mua ở chợ rồi đi qua cửa về căn hộ để nấu](../../../tests/e2e/j02-market-home-portals.spec.ts) đã qua 1/1 trong 1 phút. Ca này dùng hồ sơ thử, xác minh quầy, cân, đóng gói, biên nhận và đường về; không thay cho hành trình đủ bảy ca làm từ hồ sơ mới. Lần chạy trước đóng trình duyệt giữa lúc thao tác; lần chạy một mình đã qua. Không phải xác minh iPhone vật lý.
- Bảng thao tác thử riêng đã ghép với bố trí chợ hiện hành để đối chiếu: 8/8 ca Chromium desktop và cảm ứng giả lập 320 × 700 (mở nút ngay trong vùng nhìn thấy; Đóng/Esc trở lại bản đồ; giữ nguyên giao dịch và cách khôi phục). Không bật bảng trên main, không xóa bước duyệt và không xác nhận thiết bị thật.

## J11 · Bảng thao tác gọn ở chợ và căn hộ

Người dùng đã duyệt bật mặc định cho chợ và căn hộ. Riêng bảng thực hành logistics khi bấm người bán/bàn đóng gói/cân và bảng thao tác nấu trong căn hộ xuất hiện ngay trong khung nhìn, không cần cờ thử giao diện. Ở màn hình hẹp bảng chọn phía trên hoặc dưới để không che giữa bản đồ; có thể đóng bằng nút hoặc Esc khi không có thao tác đang xử lý. Lễ tân, phần HUD chung, nhiệm vụ và dữ liệu lưu giữ nguyên. Không thêm quyền phát hành hoặc đánh dấu nghiệm thu thiết bị thật.

## J11 · WebKit với bảng mặc định và ngắt mạng giữa lúc trả tiền

- Bản đã kiểm thử: `6502a6d95a8af26913f1fc8734347b0c31666e7c` (#457), gói `index-Du2zDts4.js`. WebKit WPE trên Linux, màn hình cảm ứng giả lập 375 × 812, chạy tách lượt: 2/2 đạt. Tại chợ, bắt đầu từ hồ sơ mới, đi qua cửa thật và nhận đúng tiền của hai ca khác ngày; nút nhận ca nằm trong tầm nhìn cả hai ngày. Tại căn hộ, dùng hồ sơ đã có nhà và nguyên liệu: chạm bếp, nhìn thấy nút sơ chế, bấm Esc để trả tiêu điểm về bản đồ rồi mở lại; nấu, tải lại, bày món, ăn và dọn.
- [Kiểm thử Chromium desktop và 375 px](../../../tests/e2e/j01-banana-concurrency.spec.ts) ngắt mạng sau khi người chơi bấm xác nhận mua hai quả chuối nhưng trước khi ghi ví. Trong lúc chờ truy cập ví, số dư giữ nguyên; khi giao dịch hoàn thành ngoại tuyến chỉ trừ 4 CNY một lần, số dư cuối là 3 CNY. Tải lại ngoại tuyến qua Service Worker rồi tải lại khi có mạng đều mở lại biên nhận cũ; không có nút trả thêm. Dữ liệu nghề, hồ sơ và túi Travel giữ nguyên. Ca bổ sung dùng số dư thử từ đầu, không thay bằng chứng bảy ca thật của B05/B08 và không mô phỏng thanh toán từ xa.
- Phạm vi được xác minh là WebKit Linux trực tuyến ở hai bảng và Chromium ngoại tuyến tại quầy. Chưa xác minh iPhone/Android vật lý. Không phải nghiệm thu trải nghiệm toàn J11 hoặc cho phép phát hành. Ưu tiên tiếp theo là đánh giá trải nghiệm trên bản hiện hành theo hai tuyến, không lặp lại kiểm thử dài đã đạt chỉ vì hồ sơ thay đổi.

## J11 · Bố cục màn hình chơi mặc định trong Life

Theo yêu cầu bật mặc định, Life đưa nhiệm vụ sang trái, bản đồ nhỏ sang phải và dải Túi đồ / Nhật ký / Từ vựng / Ví / Menu xuống dưới. Dùng chung hình thức trên các khu Life, không cần tham số bật HUD. Giờ/lịch chi tiết và các điều hướng cũ vẫn dùng được bên dưới khu chơi; Menu mở tới đó. Bản đồ hiển thị mặt bằng và vị trí thật khi khu có dữ liệu. Túi và ví chỉ đọc dữ liệu hiện có, không tự mở ví, không chạm tiến độ Travel; London không hiển thị ví Bắc Kinh. Từ vựng dùng API theo khu vực/ngôn ngữ, có thông báo khi không tải được.

Kiểm thử trên Chromium desktop và giả lập cảm ứng 375 px: chợ (các bảng, đóng/Esc, tiêu điểm, đi tới Tôn Mỹ), khách sạn (mặt bằng và tiêu điểm), căn hộ (bếp, bàn ăn, tải lại, dọn; chế độ thường vẫn không bật tính năng thử). Một lượt tích hợp sớm lộ bấm sai vị trí sau khi thanh HUD xuất hiện. Bản sửa giữ chiều cao thanh ổn định ngay từ trước khi Phaser đo canvas, không nới điều kiện kiểm thử. Chưa nghiệm thu iPhone/Android vật lý hay phát hành; không đổi Travel, cờ gameplay, dữ liệu lưu hoặc hạ tầng.

## HUD Life · Từ vựng Worker và mất mạng (2026-12-11)

- Bản ứng dụng đã kiểm tra: `0789f0fa6fee213431acac9469a44a422ae69257` (#461). Đây là batch chỉ thêm kiểm thử và ghi bằng chứng, không đổi mã chạy.
- Playwright Chromium **6/6**: desktop và giả lập 375 × 550; ga Đông Trực Môn (`车票`), tàu điện London (`single ticket`) và quán cà phê London (`menu`). Khi có mạng bảng hiện từ đúng ngôn ngữ và nghĩa tiếng Việt; ngắt mạng thì báo chưa tải được và không hiện nội dung cũ; nối lại mạng tự lấy đúng gói.
- Vite preview chuyển yêu cầu `/api` tới Worker đóng gói bằng Wrangler dry-run và thực thi trong Miniflare cục bộ. Không dùng JSON giả, không gọi D1 production. Lệnh chạy bình thường khi môi trường hỗ trợ Wrangler local: `npm run test:e2e:worker -- life-hud-vocabulary.spec.ts` sau khi build.
- Lint và format trên test mới, typecheck: đạt. Chưa kiểm tra iPhone/Android thật hoặc độ trễ production; không nghiệm thu toàn bộ J11, không mở Phase K.

## Đánh giá lại hai tuyến trên HUD hiện hành · 2026-12-11

Bản chạy: `17a3cdfe7b446a73833e95e5badde3476afcb2d9` (#462 chỉ đổi test/tài liệu), bundle `index-DVHA-BXC.js` / `LifeWalk-DTt59QY0.js` của #461. Chromium giả lập 375 × 660 trên máy cloud, giảm chuyển động như bài kiểm thử. Hai hồ sơ mới được tạo trong Studio, dùng cờ thử có sẵn của hai bài J11; không tiêm trạng thái tiến độ. Hai bài đạt (2/2), có video thật và trace cục bộ. Lượt này xem HUD và đường đi trên bản hiện hành, không chạy full regression.

| Tuyến | Quan sát trên bản ghi | Phần cần cải thiện |
| --- | --- | --- |
| Logistics | Qua cửa khách sạn → Đông Thành → Hutong → chợ bằng chạm trực tiếp. Ở chợ, bảng bám vào khung chơi và chỉ dẫn đổi theo bước. Chọn nhãn rồi cân, đóng gói, bàn giao và nhận đúng hai lần 6 CNY ở hai ca; tải lại không trả lặp. | Trước khi vào chợ, bảng nhiệm vụ chỉ ghi “Khám phá khu vực”; bài kiểm thử biết cửa tiếp theo nhưng hướng dẫn chưa nói phải đi đâu. Đổi giờ và chuyển ca vẫn kéo người chơi xuống bảng cũ dưới khung. |
| Lễ tân | Bảng mục tiêu nêu rõ việc thực hành tại quầy. Sau khi tới gặp Vương Lệ, lời thoại và nghĩa tiếng Việt có thể đọc trong bảng. Nhận 8 CNY, đặt đêm 5 CNY, vào đúng phòng qua cửa, nghỉ và tải lại ngoại tuyến giữ trạng thái. | Bảng hội thoại sau hoàn tất chiếm phần lớn khung dọc; cần so với tình huống dùng ngón tay đọc và cuộn trên điện thoại thật. |

Trace của các bước chờ canvas đổi cảnh ghi 0,87–0,95 giây cho bốn lượt cửa trong lần chạy local này; đây không phải thời gian tải production hay đo thiết bị thật. Chưa xác minh khả năng tự tìm đường của người mới, VoiceOver, iPhone/Android thật; không coi là nghiệm thu toàn bộ J11 hoặc mở K.

## Chỉ đường cho ca logistics đầu tiên · 2026-12-11

- Chỉ áp dụng cho hồ sơ logistics Bắc Kinh khởi đầu ở khách sạn, trong ca đầu và chưa nhận đơn. Bảng nhiệm vụ hiện lần lượt tên cửa thật: **Về phố Đông Thành → Vào ngõ Hutong → Đi chợ địa phương**. Vào chợ thì chỉ dẫn nhận việc ở quầy Tôn Mỹ tiếp quản.
- Kiểm tra cùng dữ liệu giờ/ca làm đang dùng ở chợ; đọc nhãn và đích cửa từ bản đồ có sẵn. Không tự di chuyển, không bật cờ thử hoặc ghi thêm trạng thái; không thay đổi các cửa, ví, lịch, nghề khác hay Travel.
- Bản ứng viên `index-B3xNDyN1.js`, `LifeWalk-BncPIUC2.js`. Build gồm typecheck và kiểm tra nội dung đã xuất bản; lint/format theo phạm vi đạt. Chromium desktop/375 × 550: 10/10 ca, gồm đi qua ba cửa từ hồ sơ mới, nhiệm vụ đổi đúng từng khu và không tự nhận đơn/trả tiền. Tuyến không hiện cho lễ tân hoặc sau giờ ca đầu. Thanh trên desktop vẫn nằm phía trên canvas (làm rõ thiết lập cuộn của bài kiểm thử ban đầu); mobile yêu cầu thấy hướng dẫn ngay trong màn hình.
- WebKit Linux 375 × 550: 3/3 ca đi cửa và kiểm tra phạm vi hiển thị.
- Vẫn là giả lập; chưa có nghiệm thu trên iPhone/Android thật hay production. Chưa sửa bảng đổi giờ/công việc dưới màn hình, chưa mở Phase K.

## Đồng hồ và lịch làm việc ngay trong HUD Life · 2026-12-11

- **Menu → Đồng hồ và lịch làm việc** mở phần giờ game, chờ 15 phút, chờ ca tiếp theo và lịch làm việc ngay trong bảng; không đóng Menu rồi cuộn cả trang như trước. Đóng bảng trả tiêu điểm về Menu. Không thêm nút vào thanh đáy.
- Dùng chung đúng một đồng hồ đang chạy: chuyển vị trí hiển thị giữ tốc độ, trạng thái chạy/tạm dừng và xác nhận qua mốc ca. Đồng hồ tự chạy vẫn dừng trong lúc mở Menu; chờ chủ động dùng luồng và khóa lưu hiện có. Bảng cũ dưới khung vẫn dùng được khi không mở mục này. Không đổi ví, lịch ca, quyền tính năng hay chế độ Du lịch.
- Bản ứng viên `index-D2Bhzxjq.js` / `LifeWalk-DWJHNsGs.js`. 8 ca Chromium đạt sau chỉnh bộ chọn ban đầu vốn đếm cả một bảng thông tin dùng chung lớp CSS: 4 ca đồng hồ desktop/375 × 550 và 4 ca hồi quy HUD khách sạn/chợ. WebKit Linux 375 × 550 đạt 2/2. Kiểm tra không cuộn toàn trang, vẫn một đồng hồ, giữ tốc độ và nút đang chạy qua đóng/mở, giữ xác nhận qua đóng Menu, chờ qua 12:00 tới 08:00 hôm sau và tải lại vẫn đúng giờ. 19 kiểm thử Node cho đồng hồ và chờ ca, build/typecheck/nội dung, lint/format theo phạm vi đạt.
- Không thử thiết bị vật lý hoặc triển khai production. J11 vẫn chờ nghiệm thu chơi; không mở Phase K từ riêng thay đổi này.
