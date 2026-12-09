# RPG05-B01 — Bốn archetype đầu tiên

- **Tìm và giao đồ thất lạc:** tiếp cận đúng điểm, nhận đúng instance, mang đúng vật tới đúng NPC. Chỉ cùng loại vật không đủ.
- **Mua đúng yêu cầu:** mặt hàng phải nằm trong nguồn quầy được khai báo, đúng người bán và đúng lượng. Nhặt vật không được tính là đã mua.
- **Hỏi và đi theo chỉ dẫn:** hội thoại đúng người và chuyển qua đích có cổng từ bản đồ nguồn. Chấp nhận đường đi hợp lệ, không bắt ép theo một cách diễn đạt.
- **Thử thách ngôn ngữ:** gặp người phù hợp, đúng câu hỏi và kết quả được xác minh, không tính đáp án có trợ giúp vào mục tiêu độc lập.

Compiler kiểm tra entity/cổng từ bản đồ, tìm đường tới điểm cần thao tác, scope hành trình, tài nguyên và trùng đồ thị mục tiêu. Mẫu tiếng Việt đầy đủ chủ ngữ, hành động, danh từ và đơn vị khi đếm. Seed chọn từ pool có scope, ưu tiên kỹ năng, lọc nhiệm vụ đã nhận thưởng; cùng input không đổi vì thứ tự nguồn. Tracker nhận sự kiện đúng thứ tự, không nhận event từ phiên khác hoặc snapshot sai điều kiện. Chỉ trả khóa xác nhận thưởng; không ghi ví nếu chưa đi qua giao dịch inventory.

Tài nguyên trong unit là fixture kiểm thử, không tuyên bố có thêm học liệu hoặc quest tự sinh trên game ở B01.

## B02 — Hai tuyến hỏi đường có thể chơi

Chợ → Hutong và Hutong → chợ dùng NPC/cổng thực đã có. Nhận nhiệm vụ trong **Nhiệm vụ quanh đây**, gặp đúng người để thấy chỉ dẫn rồi đi qua đúng cổng. Bộ chọn dùng seed; pilot hiện chỉ có một tuyến đủ điều kiện tại mỗi điểm xuất phát, không gọi đó là đa dạng ngẫu nhiên. Trạng thái chạy được lưu versioned, xác thực evidence đúng scope và giữ thứ tự qua reload. Từng tuyến tặng một bưu thiếp vào Hành lý; ledger từ chối nhận lặp khi lưu lại, refresh hoặc đổi map.

B02 dùng hai chỉ dẫn tiếng Việt do dự án biên soạn cho bản đồ hư cấu, không thêm bài đánh giá tiếng Trung, không đồng bộ và không chặn khám phá thông thường.

## B03 — Tìm và trả chiếc túi giấy của quầy

Khi Tiểu Hà đã nhờ tìm túi và túi còn trên bản đồ, bộ chọn ưu tiên cơ chế tìm–trả. NPC và vật thể dùng cùng định danh, vị trí và nhãn từ pilot, không tạo bản sao. Mục tiêu nhận đúng hành động nhặt và giao qua kho đồ, đối chiếu cả ID instance và người nhận. Tải lại sau khi nhặt vẫn nhận đúng tiến độ và chỉ có một bưu thiếp. Nếu túi đã được nhặt hoặc trả trước khi nhận, không đề nghị nhiệm vụ này. Hai tuyến hỏi đường vẫn có thể chơi.

## B04 — Nhiệm vụ hội thoại dùng bài có sẵn

Hai nhiệm vụ tùy chọn tại chợ/Hutong tham chiếu đúng kịch bản và NPC trong registry phát hành đang dùng. Mở hội thoại chưa được tính là hoàn thành; chỉ nút dẫn đến một kết thúc thành công mới phát sự kiện `NPC_CONVERSATION_COMPLETED`. Nhánh cần thử lại không trả thưởng. Khóa bưu thiếp giữ đúng một phần thưởng mỗi nhiệm vụ. Không thêm bài dịch hoặc cấp độ mới, không bật AI.

## B05 — Quầy táo trong game

Bên cạnh hội thoại mẫu của Tôn Mỹ có một quầy thật dùng ví mô phỏng. Giá được định nghĩa bằng fen nguyên; số lượng giới hạn, hàng hữu hạn và không tự nhập lại khi đã hết. Mua sai số lượng vẫn là giao dịch hợp lệ trong game nhưng không hoàn thành nhiệm vụ yêu cầu đúng hai quả. Evidence từ giao dịch thành công cho đúng NPC, item và count; không dùng kết quả hội thoại để suy ra đã mua. Một bưu thiếp qua ledger sau khi bài yêu cầu đạt.

## B06 — Nhiệm vụ luyện câu có bài đã phát hành

Ở sân bay có thể nhận nhiệm vụ luyện câu, gặp Lý Mai và làm đúng bài `airport-baggage-check` đang phát hành tại điểm này. Câu chưa đối chiếu được không bị chấm sai và không hoàn thành nhiệm vụ; phương án diễn đạt thay thế được bài công nhận vẫn đạt. Chỉ phát evidence về ID bài và kết quả, không đưa câu nhập vào nhật ký. Không tạo bản dịch, câu hỏi hay chuẩn trình độ mới.

## B07 — Tìm đúng người

Biên dịch hai tuyến chợ–Hutong từ cổng thật và vai trò NPC ở đích. Khác với nhiệm vụ hỏi đường, đến đúng khu chưa được tính hoàn thành: phải gặp đúng cư dân/người bán được mô tả. Nguồn chỉ dẫn tiếng Việt lấy vai trò của nhân vật trong dữ liệu bản đồ. Không sinh thêm người, điểm đến hoặc lời dịch chưa xác minh.

## B08 — Giao hàng qua hai khu

Mua hai quả táo ở quầy của Tôn Mỹ, đi qua cổng về ngõ Hutong rồi giao đúng hai quả cho Trần Tú bằng nút giao đồ. Có táo hoặc mới qua cổng chưa hoàn thành nhiệm vụ. Inventory chuyển stack từ người chơi sang đúng người nhận, kiểm bản đồ và khóa giao dịch không lặp rồi mới phát sự kiện. Không đổi số dư thêm khi giao; ví chỉ bị trừ ở bước mua.

## B09 – Giao táo qua gián đoạn

Khi khởi tạo cảnh đến đúng khu, chỉ phát lại biên nhận từ kho đồ local còn bền vững nếu sổ giao dịch có chính mã chuyển táo và người nhận đang sở hữu đúng hai quả. Nhật ký phải thật sự chờ bước giao đúng người; đường qua cổng vẫn được kiểm tra. Không mua/giao lại và không cấp quà ngoài ledger hiện tại.

## B10 – Thu gom từ hai điểm ở chợ

Tôn Mỹ giao nhiệm vụ lấy một phiếu thử trái cây và một phiếu đóng gói đã dành sẵn. Compiler nhận danh sách điểm tương tác và kiểm tra đường đi, vật phẩm hợp lệ và định danh không trùng. Mỗi điểm chỉ có nút lấy khi đúng bước; kho lưu từng phiếu riêng và ngăn cấp trùng.

## B11 – Sửa món phục vụ nhầm

Nhiệm vụ dùng quầy nhận món thật trong bản đồ quán ăn. Sau khi nói chuyện với Cao Giai, người chơi xem món trên khay rồi quay lại để dùng cuộc hội thoại đổi món riêng, không ghi nhận cuộc hội thoại gọi món thường. Lưu tiến độ bằng nhật ký nhiệm vụ hiện có, dùng kho đồ để cấp thưởng đúng một lần.

## B12 – Giải lời nhắn ở ngõ Hutong

Trần Tú chỉ người chơi đến bảng lời mời và cảm ơn, nơi có lời nhắn nói về một cửa có chuông. Sau khi hiểu đúng lời nhắn, người chơi cần tương tác với bảng số nhà và chuông cửa thật trong bản đồ. Sai câu trả lời hoặc tới nhầm điểm không hoàn thành; dùng nhật ký và kho thưởng có sẵn.

## B13 – Trả đúng túi giấy

Hai túi ở bàn đóng gói có định danh riêng. Người chơi hỏi Tôn Mỹ, xem hai túi và báo lại đúng màu dây bà mô tả. Chọn sai không thay đổi kho. Chọn đúng chuyển túi từ bàn qua người chơi tới Tôn Mỹ trong một lần ghi, còn túi kia ở lại bàn. Có thể thử ghi nhận lại biên nhận mà không chuyển túi hai lần.

## B14 – Chỉ đường tới ga

Nhiệm vụ dùng lời hỏi tiếng Trung của Lý Văn ở Đông Thành. Chọn câu chỉ đúng ga là điều kiện để ghi nhận lần qua cổng có thật; tại ga, người chơi còn phải gặp đúng Hà Bình. Chọn sai điểm đến hoặc vào ga trước khi trả lời không cấp thưởng.

## B15 – Kiểm kê và kiểm thử danh mục

Bảng ánh xạ chế độ thay điều kiện lồng dài trong hàm chọn nhiệm vụ, giữ nguyên điều kiện kho và nhiệm vụ tìm túi. Test sử dụng đúng danh mục khi game nạp, không dùng bộ dữ liệu giả riêng để đếm tuyến.

## B16 – Cân lại táo

Dùng cân thật trong bản đồ. Nhật ký lưu bằng chứng xem số cân, chọn câu yêu cầu cân lại 500 gam và kiểm số mới. Âm lượng, tiền và hàng của cửa hàng không bị thay đổi.

## B17 – Bộ sinh phiếu hàng

Sáu điểm có sẵn × ba mặt hàng ở mỗi điểm. Hai món phải từ hai quầy khác nhau: 15 cặp quầy × 9 cặp món = 135 biến thể. Không đếm thứ tự đảo, seed, tên mới hay màu khác. Phiếu dùng mục từ đã có trong game, và mỗi nhãn đúng cần được xác nhận khi người chơi thật sự tới quầy đó. Kiểm đường đi từ NPC qua hai quầy tới bàn đóng gói bằng route engine. Lưu được giữa chừng. Mỗi phiếu chỉ hoàn thành một lần; bưu thiếp chung của cơ chế chỉ cấp một lần để không làm đầy kho. Đây là đối chiếu nhãn và bàn giao phiếu, không trừ tiền hay giả lập mua hàng.

## B18 – Túi hàng bị để lẫn nhãn

Tương tác ở sạp đồ khô làm xuất hiện túi cần dán nhãn. Chọn đường thì túi ở nguyên chỗ; chọn muối thì chương trình định nghĩa di chuyển túi tới khu đóng gói. Bàn giao mới kết thúc và dọn vật phẩm. Dùng cùng hạ tầng sự kiện dữ liệu với thẻ thử trái cây. Hai tình huống không khởi chạy chồng nhau; thoát khu dọn sự kiện tùy chọn chưa hoàn thành.

## B19 – Phiếu giao hàng bị rơi

Điểm cân làm xuất hiện phiếu hướng dẫn bằng tiếng Trung. Sau khi tìm được phiếu, người chơi mang tới bàn đóng gói. Không cấp biên nhận nếu chưa tìm phiếu hoặc ghé nhầm quầy; sau bàn giao, kho đồ nhận đúng một Biên nhận giao phiếu. Ánh xạ mã hiệu ứng vào giao dịch kho cố định và kiểm biên nhận khi khôi phục, nên không thêm lần nữa sau tải lại.

## B20 – Cụm sự kiện ở chợ

- Thẻ thử trái cây → hết mẫu và bổ sung giỏ → lời mời thử mẫu mới.
- Túi dán nhầm nhãn → cân lại 500 gam cà rốt → đối chiếu bảng giá với số lượng cam.
- Phiếu giao hàng bị rơi → trả túi đường về đúng sạp → bưu thiếp cảm ơn.
- Tình huống độc lập: tìm túi đựng ô và trả cho chủ.

Điều kiện của mỗi phần sau được suy ra từ kết quả thành công trong nhật ký của phần trước. Hủy, đi ra khỏi chợ hoặc mất nhật ký điều kiện không tự mở phần tiếp theo. Trường hợp đang chơi có thể chọn “Để sự kiện này sau” trong bảng Nhiệm vụ; chỉ chạy một sự kiện tại một thời điểm. Vật thể được tạo, di chuyển và dọn trên bản đồ; không giao vật phẩm hai lần khi tải lại.
