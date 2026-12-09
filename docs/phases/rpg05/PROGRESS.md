# Tiến độ RPG05

- B01 đã vào main `3855a8f` qua [PR #47](https://github.com/duongtuanvu/lingotrip/pull/47), [CI PASS](https://github.com/duongtuanvu/lingotrip/actions/runs/48100201066): bốn cơ chế trong engine, seed/validation và tracker evidence.
- B02 nhánh `feature/rpg05-b02-market-quest-content`: hai tuyến chỉ đường thật, lưu tiến độ và bưu thiếp inventory. Đã merge vào `1385c86` qua PR #48 dựa vào kiểm thử local theo quy trình mới.
- B03 sau merge: nối tìm/trả đúng vật và thử thách câu hỏi phù hợp; thêm mục tiêu và cách thắng khác nhau trước khi kiểm kê 100 biến thể. Chưa hoàn thành RPG05.

- B03: tìm và trả túi giấy được nối với kho đồ và NPC Tiểu Hà; mở tiếp thử thách/bán hàng và pool lớn hơn ở các batch sau.
- B03 đã merge bằng kiểm thử local qua [PR #49](https://github.com/duongtuanvu/lingotrip/pull/49) ở `bc0153a`.
- B04 nối hai nhiệm vụ hội thoại có tài nguyên xác minh từ registry, vẫn chưa đạt mốc 100 biến thể.
- B04 đã merge qua [PR #50](https://github.com/duongtuanvu/lingotrip/pull/50) tại `e478f97` sau test local.
- B05: quầy và nhiệm vụ mua thật vào UI. Chưa xác nhận merge; mục tiêu 100 biến thể vẫn mở.
- B05 đã merge [PR #51](https://github.com/duongtuanvu/lingotrip/pull/51) tại `8f4296c` sau test local.
- B06 nối nhiệm vụ luyện câu sân bay để dùng đúng bài có sẵn. Vẫn chưa đạt mốc 100 biến thể ở chợ.
- B06 đã merge [PR #52](https://github.com/duongtuanvu/lingotrip/pull/52) tại `56ac81f` sau test local.
- B07 thử hai tuyến tìm đúng NPC, tách biệt với yêu cầu chỉ đi tới đúng khu.
- B07 đã merge qua [PR #53](https://github.com/duongtuanvu/lingotrip/pull/53) ở `5f81886` sau test local.
- B08 nối giao táo qua chợ và Hutong; chưa đủ 100 biến thể kiểm chứng ở chợ.

- B09 vào `1ca620c` qua PR #55: khôi phục giao táo.
- B10 vào `745ec92` qua PR #56: thu gom hai phiếu từ hai quầy.
- B11 thử nhiệm vụ xem món bị nhầm rồi nhờ đổi món; chưa đạt 100 biến thể.

- B11 vào `bfb6e96` qua PR #57: xem món và nói câu đổi món phù hợp.
- B12 thử cơ chế giải lời nhắn và đi đến đúng điểm hẹn ở ngõ Hutong.

- B12 vào `2384da8` qua PR #58: giải lời nhắn và tìm đúng điểm hẹn.
- B13 kiểm tra nhận dạng túi và chuyển đúng định danh trong kho.

- B13 vào `ba95380` qua PR #59: nhận dạng đúng túi của Tôn Mỹ.
- B14 kiểm thử chỉ đường ở Đông Thành rồi tới ga Đông Trực Môn.

- B14 vào `b271327` qua PR #60: chỉ đường tới ga Đông Trực Môn.
- B15 kiểm kê 15 tuyến, 5 khu, 12 cơ chế; chỉ 8 tuyến bắt đầu ở chợ. Chưa đạt mốc 100.

- B15 vào `70c8fef` qua PR #61.
- B16: cân ở quầy đọc 750 gam, chọn câu hỏi lại đúng 500 gam, quay lại xác minh; không làm thay đổi ví.
- Batch kế tiếp hướng tới 100 biến thể bằng danh sách hàng sinh từ nhiều quầy, mỗi tổ hợp phải có đường chơi và mục tiêu ngôn ngữ kiểm chứng được.

- B16 vào `c41043b` qua PR #62: kiểm và cân lại đúng 500 gam.
- B17 bổ sung 135 biến thể phiếu chuẩn bị hàng chơi tại chợ, cùng một cơ chế và 15 cặp quầy. Mốc số lượng biến thể không thay thế những cơ chế còn thiếu của RPG05.

- B17 vào `0f906cf` qua PR #63: mốc 100 biến thể, không tính vào số sự kiện động.
- B18 thêm sự kiện dán nhãn, với vị trí túi thay đổi sau câu trả lời đúng. Đã ưu tiên theo yêu cầu riêng; RPG06-B01 chưa merge.

- B18 vào `524cafd` qua PR #64: dán nhãn muối làm túi đổi vị trí.
- B19 thử sự kiện phiếu giao hàng rơi, lần đầu nối phần thưởng sự kiện dữ liệu vào sổ kho.

- B19 vào `dcc6a5d` qua PR #65: sự kiện tìm phiếu có biên nhận trong kho.
- B20 kết nối 10 tình huống ở chợ thành ba chuỗi và một sự kiện độc lập. Mốc pilot này không phải 20 cơ chế hay 100 mẫu sự kiện của toàn hành trình.
