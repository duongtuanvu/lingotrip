# Roadmap chính thức · ACTIVE

| Phase | Phụ thuộc                    | Đầu ra / tiêu chí                                                                                                                                                                                                                                                   |
| ----- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00    | —                            | Nguồn tài liệu chính duy nhất, chuyển tài liệu cũ thành tham chiếu; không xóa lịch sử.                                                                                                                                                                              |
| A     | 00                           | Đối chiếu source/PR/nhánh, bản đồ đang dùng, save và trạng thái kiểm thử với main đã xác minh.                                                                                                                                                                      |
| B     | A                            | RC 2.5D: build/type/lint/format/content, Node, Chromium, Worker, WebKit, tài nguyên offline và D1 local. Production được đánh giá riêng.                                                                                                                            |
| C     | —                            | **SKIPPED** theo quyết định người dùng: bỏ MiniMax, không xin key/không gọi dịch vụ.                                                                                                                                                                                |
| D     | A; B đang kiểm thử song song | Art Bible và ba hướng đồng đề tài: Soft Cozy Modern / Premium Modern Chibi / Stylized Urban Life; nam/nữ/NPC, môi trường đương đại, animation có chân chạm sàn. D05 game-first UI và D06 immersive interaction UX theo [spec](art/GAME_FIRST_UX.md), chỉ trong Lab. |
| E1    | D                            | Visual Design Lab độc lập: Character Studio, Modern Street, Apartment, Workplace, Store & Café, Lighting & Camera. Link chơi được, ảnh/video thật và số đo ban đầu; có game-first HUD, hội thoại và tương tác học tại chỗ, duyệt cả art và UI/UX tại Gate 1.        |
| E2    | Gate 1                       | Pilot opt-in trên một khu có NPC, đồ vật, hội thoại, quest, học liệu, cửa, save/reload; so sánh art cũ/mới, giữ ID và dữ liệu; yêu cầu Gate 2.                                                                                                                      |
| E3    | Gate 2 **và** Gate 3         | Migrate từng khu, có fallback, cache/asset registry và test quest/save/navigation. Không đồng nghĩa deploy.                                                                                                                                                         |
| F     | E3 được nghiệm thu           | Tạo nhân vật, ngoại hình, trang phục, quốc gia, nghề và xuất phát điểm.                                                                                                                                                                                             |
| G     | F                            | Giờ/ngày/tuần, lịch làm, thu–chi, nhà, quan hệ, sự kiện và save versioned.                                                                                                                                                                                          |
| H     | G                            | Công việc, đồng nghiệp, hội thoại chuyên ngành, thăng tiến và câu chuyện đa nhánh.                                                                                                                                                                                  |
| I     | G/H                          | Đồng hồ sống, NPC theo lịch/di chuyển/làm việc/trò chuyện, giờ địa điểm, quan hệ, lời mời, thời tiết, sự kiện và cuối tuần; I01–I12.                                                                                                                                |
| J     | H/I                          | Vòng đời Bắc Kinh: mua thực phẩm, nấu ăn, sinh hoạt, gặp gỡ, thể thao, gia đình, kinh tế và cốt truyện nhiều nhánh; J01–J11.                                                                                                                                        |
| K     | J                            | Mở rộng quốc gia với nội dung, bối cảnh và văn hóa riêng, không chỉ thay texture.                                                                                                                                                                                   |
| L     | Các phần liên quan           | Tối ưu trình duyệt và thiết bị thật, production checklist và quyền phát hành riêng.                                                                                                                                                                                 |

### Phase D — các batch

D00–D04 giữ nguyên phạm vi art/character/environment/animation. D05 — Game-first UI Redesign; D06 — Immersive Interaction UX. Xem [tiêu chí chi tiết](art/GAME_FIRST_UX.md). Cả hai phải có demo tương tác trong E1 trước Gate 1; không thay đổi game mặc định.

F–H đã có các batch runtime theo checklist và hồ sơ tiến độ; I/J được mở theo phụ thuộc, K/L vẫn theo roadmap. Không xây runtime trước phase và gate liên quan. Thiết bị thật vẫn là điều kiện phát hành, không chặn thiết kế hoặc preview độc lập.

### Phase E3: checklist batch

- [x] Cartoon v4 cho 16 map, có bản Classic dự phòng ([#266](https://github.com/duongtuanvu/lingotrip/pull/266)).
- [x] Chợ Bắc Kinh: chọn, cân, đóng gói và thanh toán một đơn táo ([#267](https://github.com/duongtuanvu/lingotrip/pull/267)).
- [x] Chợ: kiểm tra mua nhanh không bật bản thử và khôi phục đơn ngoại tuyến (ca bổ sung trong [#267](https://github.com/duongtuanvu/lingotrip/pull/267)).
- [x] Đông Trực Môn: lấy vé mẫu, quét và qua cửa tàu ([#270](https://github.com/duongtuanvu/lingotrip/pull/270)).
- [x] Khách sạn: nói chuyện với lễ tân, nhận thẻ mẫu, chọn tầng và vào phòng ([#269](https://github.com/duongtuanvu/lingotrip/pull/269)).

- [x] Bật Cartoon và các thao tác E3 đã duyệt trên URL thường; giữ mở bản Classic theo yêu cầu.

Ba luồng đã đi qua bản thử trước khi trở thành mặc định. Đánh dấu trên đây là trạng thái đã merge và kiểm tra kỹ thuật; không đồng nghĩa sản phẩm đã qua nghiệm thu thiết bị thật hay được duyệt phát hành chính thức.

### Phase F: checklist batch

- [x] F01: tạo và lưu riêng hồ sơ nhân vật Life, giữ nguyên chuyến đi cũ ([#265](https://github.com/duongtuanvu/lingotrip/pull/265)).
- [x] F02-B01: chọn kiểu tóc và trang phục, xem tám ảnh, lưu riêng theo quốc gia.
- [x] F02-B02: chọn điểm xuất phát và nối lượt chơi Life riêng từ hồ sơ đã lưu.
- [x] F03-B01: gắn atlas theo tóc/trang phục Life đã lưu vào luồng Đi thử Life, giữ nguyên avatar du lịch và NPC.
  - Xác minh trên ứng viên chính xác ở Bắc Kinh và London: nhân vật đứng/đi theo hướng, qua cổng, tải lại và mở lại offline. Kiểm tra desktop, 375 px giả lập và chế độ giảm chuyển động.
  - Nếu thiếu một ảnh bắt buộc, dùng cả bộ ảnh gốc thay vì đổi ngoại hình giữa các khung. Không gộp pose ngồi/ăn hoặc Phase G vào batch này. Bản Studio riêng không thay kiểm thử tích hợp.
- [x] F04: xem góc đứng của trang phục đã chọn, dùng cùng atlas với game và giữ chân dung khi ảnh lỗi; thay cho #275.
- [x] F05: kiểm tra Service Worker phục hồi trang phục Life ngoại tuyến trên Chromium và WebKit Linux; không thay cho kiểm tra iPhone thật.
- [x] F06: tích hợp hai mẫu đi bộ đã duyệt cho Life; giữ nguyên sáu lựa chọn khác. [Phạm vi và bằng chứng](phases/f06/CHARACTER_WALK.md).

### Phase G: checklist batch

- [x] G01: đồng hồ ngày/tuần theo phút trong game, không tự tăng khi người chơi vắng. [Chi tiết](phases/g01/LIFE_CLOCK.md).
- [x] G02: lưu đồng hồ Life theo điểm đến, bảo vệ bản ghi và chống hai tab ghi đè. [Chi tiết](phases/g02/LIFE_CLOCK_STORAGE.md).
- [x] G03: xem giờ/ngày/tuần và chủ động chờ 15 phút trong Đi thử Life. [Chi tiết](phases/g03/LIFE_CLOCK_UI.md).
- [x] G04: lịch học/làm theo vai trò, hiển thị ca hiện tại hoặc ca kế tiếp trong Đi thử Life. [Chi tiết](phases/g04/LIFE_SCHEDULE.md).
- [x] G05: bộ tính thu–chi Life Bắc Kinh dùng ví hiện có và mã chống lặp. [Chi tiết](phases/g05/LIFE_WALLET.md).
- [x] G06: ví Life Bắc Kinh lưu riêng, chống ghi đè, chỉ nhận giao dịch hợp lệ qua G05. [Chi tiết](phases/g06/LIFE_WALLET_STORAGE.md).
- [x] G07: mở ví Life Bắc Kinh theo thao tác, xem số dư và lịch sử. [Chi tiết](phases/g07/LIFE_WALLET_UI.md).
- [x] G08: buổi thực hành có trả công tại lễ tân Bắc Kinh; nhận đúng một lần mỗi ca. [Chi tiết](phases/g08/FIRST_PAID_TRAINING.md).
- [x] G09: chọn và trả tiền mua 1 chai nước bằng ví Life, nhận đồ vào túi. [Chi tiết](phases/g09/LIFE_SHOP_WATER.md).
- [x] G10: đặt một đêm ở khách sạn Bắc Kinh, xác nhận trả theo ngày và nghỉ tại giường. [Chi tiết](phases/g10/LIFE_LODGING.md).
- [x] G11: Vương Lệ ghi nhớ buổi thực hành có nhận công; không tính điểm từ lời chào. [Chi tiết](phases/g11/LIFE_NPC_MEMORY.md).
- [x] G12: lời nhắn thực hành ngày sau từ Vương Lệ, mở qua vật thể trong Life Bắc Kinh. [Kiểm chứng lại ở J07-B01](phases/j07/LIFE_PHONE.md#hộp-thư-dùng-lại-lời-nhắn-g12).
- [x] G13: xác minh hành trình tích hợp Life qua nhiều ngày từ thao tác thật. [Chi tiết](phases/g13/BEIJING_LIFE_LOOP.md).
- [x] G14: chỗ nghỉ theo tuần, có hạn và chi phí xác nhận rõ; giữ chỗ nghỉ một đêm và dữ liệu cũ. [Chi tiết](phases/g14/WEEKLY_STAY.md).
- [x] G15: căn hộ mẫu Life có cửa tại phố Đông Thành, độc lập với khách sạn và Travel. [Chi tiết](phases/g15/DONGCHENG_APARTMENT.md).
- [x] G16: thuê căn hộ theo kỳ trong Life, có giá/hạn và nghỉ ở nhà khi còn hạn. [Chi tiết](phases/g16/APARTMENT_LEASE.md).

### Phase H: checklist batch

[Nghiệm thu từng tuyến nghề](phases/h/CAREER_ACCEPTANCE.md). Phạm vi kỹ thuật Bắc Kinh được nghiệm thu ở H22; production và nghề ngoài phạm vi giữ riêng.

- [x] H01: ca logistics đầu tiên ở chợ Bắc Kinh, từ yêu cầu, nhận diện nhãn đến bàn giao. [Chi tiết](phases/h01/MARKET_LOGISTICS.md).
- [x] H02: thể hiện gói đã dán nhãn khi người chơi mang, khôi phục khi tải lại và gỡ khi bàn giao hoặc hết ca. [Chi tiết](phases/h02/CARRY_MARKET_PARCEL.md).
- [x] H03: ca logistics đường trắng có thêm bước cân 500 g trước bàn giao. [Chi tiết](phases/h03/SUGAR_WEIGHT_ORDER.md).
- [x] H04: công mô phỏng sau bàn giao hợp lệ, không mất khoản đủ điều kiện khi tải lại, qua ngày hoặc đổi tab; không trả trùng. [Chi tiết](phases/h04/LOGISTICS_WAGES.md).
- [x] H05: từ một ca logistics đã trả công, nhận lời mời, tới cân để hiểu yêu cầu đối chiếu phiếu hàng và báo kết quả tại Tôn Mỹ. [Chi tiết](phases/h05/ORDER_CHECK_CAREER.md).
- [x] H06: phát triển nghề khách sạn: tình huống xác minh trả phòng tại quầy lễ tân, với hội thoại và lựa chọn xử lý; tách khỏi đặt phòng của người chơi. [Chi tiết và kiểm thử](phases/h06/HOTEL_CHECKOUT_WORK.md).
- [x] H07: tuyến nhân viên cửa hàng tiện lợi; nhận yêu cầu từ Kiều Tân, chuẩn bị đúng loại/số lượng đồ uống và giao tại quầy. [Chi tiết và kiểm thử](phases/h07/RETAIL_CAREER.md).
- [x] H08: xử lý đơn logistics có sai lệch; giữ hàng, cân lại và chuyển Tôn Mỹ duyệt trước khi gửi. [Chi tiết và kiểm thử](phases/h08/DISPATCH_EXCEPTION.md).
- [x] H09: nhân viên nhà hàng ghi món, số bát và sở thích gia vị, rồi bàn giao phiếu cho bếp. [Chi tiết và kiểm thử](phases/h09/RESTAURANT_WORK.md).
- [x] H10: xử lý phiếu đổi món tại nhà hàng, đối chiếu món/số bát/ghi chú và báo bếp hủy phiếu cũ. [Chi tiết](phases/h10/RESTAURANT_AMENDMENT.md).
- [x] H11: xử lý tình huống hết hàng ở cửa hàng tiện lợi; xác nhận với khách trước khi chuẩn bị và bàn giao. [Chi tiết](phases/h11/RETAIL_SUBSTITUTE.md).
- [x] H12: xử lý yêu cầu trả phòng muộn tại khách sạn qua Bảng dịch vụ; xác nhận giới hạn và không gia hạn thuê phòng của người chơi. [Chi tiết](phases/h12/HOTEL_LATE_CHECKOUT.md).
- [x] H13: định hướng tân sinh viên Life ở Sân ga mùa hạ, đọc giờ, nhận tài liệu, điểm danh và về vị trí trước đó. [Chi tiết](phases/h13/STUDENT_ORIENTATION.md).
- [x] H14-B01: văn phòng Đông Thành có cửa thật, đi được và lưu/tải lại trong phòng. [Chi tiết](phases/h14/OFFICE_SPATIAL.md).
- [x] H14-B02: mở nghề văn phòng với ca dời lịch họp, tra bảng phòng và báo lại cho Lý Mai. [Chi tiết](phases/h14/OFFICE_SHIFT.md).
- [x] H15: nghề nhà máy với phòng thực hành, kiểm tra bốn nhãn và báo cáo cho quản ca Lâm. [Chi tiết](phases/h15/FACTORY_QUALITY.md).
- [x] H16: nối ca logistics sau H08, kiểm nhãn, đặt hàng ở xe chờ và xác nhận nơi nhận với Tôn Mỹ. [Chi tiết](phases/h16/DISPATCH_DESTINATION.md).
- [x] H17: nhật ký nghề đọc tiến độ thực và cho biết bước tiếp theo; không ghi thêm thành tích. [Chi tiết](phases/h17/CAREER_JOURNAL.md).
- [x] H17-B02: nhật ký văn phòng và nhà máy, đọc tiến độ thật và cập nhật cùng lượt chơi. [Chi tiết](phases/h17/OFFICE_FACTORY_JOURNAL.md).
- [x] H17-B03: nhật ký logistics phân biệt xác nhận địa chỉ, chờ bàn giao và đã giao. [Chi tiết](phases/h17/DISPATCH_JOURNAL.md).
- [x] H18: sinh viên đọc thông báo đổi phòng, xác định nhóm học và báo lại. [Chi tiết](phases/h18/STUDENT_CLASSROOM.md).
- [x] H19: nhân viên nhà máy tạm giữ đúng thùng và báo cách xử lý. [Chi tiết](phases/h19/FACTORY_QUARANTINE.md).
- [x] H20: nhân viên văn phòng xử lý lịch trùng qua lựa chọn đổi giờ hoặc đổi phòng. [Chi tiết](phases/h20/OFFICE_CONFLICT.md).
- [x] H21: khách tiếp theo từ chối đổi đồ uống; xác nhận không bán và không thu tiền. [Chi tiết](phases/h21/RETAIL_REFUSAL.md).
- [x] H22-B01: kiểm thử liền mạch sinh viên, văn phòng và nhà máy, không dựng kết quả nhiệm vụ. [Chi tiết](phases/h22/CAREER_WALKTHROUGHS.md).
- [x] H22-B02: kiểm thử liền mạch từ thực hành nhận công đến trả phòng muộn tại khách sạn. [Chi tiết](phases/h22/CAREER_WALKTHROUGHS.md#h22-b02--khách-sạn).
- [x] H22-B03: kiểm thử liền mạch logistics, bán lẻ và nhà hàng không dựng kết quả. [Chi tiết](phases/h22/CAREER_WALKTHROUGHS.md#h22-b03--logistics-bán-lẻ-và-nhà-hàng).
- [x] Nghiệm thu kỹ thuật phạm vi Phase H tại Bắc Kinh (không phải nghiệm thu production). [Đối chiếu](phases/h/CAREER_COVERAGE.md).

### Phase I: checklist batch

[Đặc tả Living World & NPC Simulation](phases/i/LIVING_WORLD.md). Hoàn tất phạm vi H và nghiệm thu tuyến nghề trước khi mở I01. I01–I12 phải tạo thế giới tự vận hành, không chỉ thêm câu hỏi hoặc NPC đứng im. Chưa đánh dấu đạt khi chưa có bằng chứng tích hợp.

- [x] I01: nghiệm thu kỹ thuật bản thử Bắc Kinh ([bằng chứng](phases/i01/PREVIEW_ACCEPTANCE.md)); đồng hồ tự chạy khi chơi, tốc độ/pause/chờ, ngày đêm và vòng ca làm–nghỉ–tan ca; giữ đồng hồ G.
  - [x] I01-B01: chính sách tính giờ và buổi trong ngày, chưa nối runtime. [Chi tiết](phases/i01/CLOCK_POLICY.md).
  - [x] I01-B02: bản thử đồng hồ foreground có tốc độ, tạm dừng và giữ bản lưu v1. [Chi tiết](phases/i01/LIVE_CLOCK_PREVIEW.md).
  - [x] I01-B03: bản thử ánh sáng chiều tối/đêm, giữ nhãn và thao tác. [Chi tiết](phases/i01/LIFE_AMBIENT_LIGHT.md).
  - [x] I01-B04: dừng trước khi tan ca và xác nhận chờ qua mốc. [Chi tiết](phases/i01/SHIFT_BOUNDARY.md).
  - [x] I01-B05: nghiệm thu tranh chấp giữa hai tab và mở lại ngoại tuyến qua Service Worker.
- [x] I02: nghiệm thu lịch trong bản thử hai NPC theo vai trò/ngày làm-nghỉ, giữ lối gặp NPC nhiệm vụ. [Bằng chứng](phases/i02/NPC_SCHEDULE_PREVIEW.md).
  - [x] I02-B01: quy tắc lịch hai NPC thử nghiệm, không đổi nhiệm vụ hay vị trí. [Chi tiết](phases/i02/NPC_SCHEDULES.md).
  - [x] I02-B02: lịch trong HUD và ca kế tiếp của Lý Mai/Lâm.
- [x] I03: kỹ thuật trong bản thử xưởng ↔ Đông Thành; NPC đi bộ, nhường đường, qua cửa và giữa map theo lịch, không nhân đôi.
  - [x] I03-B01: lõi đường đi một chiều dùng lại bước đi RPG06; chưa nối NPC. [Chi tiết](phases/i03/NPC_PATH_CORE.md).
  - [x] I03-B02: Lâm đi trong phòng, giữ vùng chạm và khôi phục sau tải lại. [Chi tiết](phases/i03/FACTORY_NPC_WALK.md).
  - [x] I03-B03: giữ đúng trạng thái qua cửa thật khi người chơi chuyển bản đồ. [Chi tiết](phases/i03/FACTORY_DOOR_CONTINUITY.md).
  - [x] I03-B04: quy tắc bàn giao một NPC giữa hai vùng, chưa ghép cảnh.
  - [x] I03-B05: nhân vật đi tới cửa thật theo cả hai hướng trong bản thử. [Kiểm thử](phases/i03/FACTORY_NPC_PORTALS.md).
  - [x] I03-B06: nhường người chơi đứng chắn lối, đi tiếp khi thông lối. [Kiểm thử](phases/i03/FACTORY_NPC_YIELD.md).
- [x] I04: kỹ thuật trong bản thử nhà máy, văn phòng và logistics; NPC thực hiện công việc thật theo nghề, player thao tác vật thể, nghỉ trưa/tan ca.
  - [x] I04-B01: Lâm tự kiểm tra nhãn mẫu trong ca. [Bằng chứng](phases/i04/FACTORY_LABEL_WORK.md).
  - [x] I04-B02: Lý Mai kiểm tra phiếu lịch họp, giữ H20. [Bằng chứng](phases/i04/OFFICE_AGENDA_WORK.md).
  - [x] I04-B03: Tôn Mỹ đóng gói và hành trình bàn giao tiếp tục hoạt động. [Bằng chứng](phases/i04/MARKET_PACKING_WORK.md).
- [x] I05: kỹ thuật bản thử sân bay, hội thoại NPC–NPC nhiều lượt theo ngữ cảnh, player nghe/tham gia tùy chọn.
  - [x] I05-B01: quy tắc và nội dung hội thoại sân bay. [Chi tiết](phases/i05/AIRPORT_OVERHEARD_CORE.md).
  - [x] I05-B02: bong bóng theo lượt nói, khu nghe, nút tham gia và kiểm thử trình duyệt. [Bằng chứng](phases/i05/AIRPORT_OVERHEARD_PREVIEW.md).
  - [x] I05-B03: tạm dừng giữa lượt, tín hiệu người nói và giảm chuyển động. [Bằng chứng](phases/i05/AIRPORT_OVERHEARD_PAUSE.md).
- [x] I06: kỹ thuật trong bản thử các địa điểm mẫu; giờ mở/đóng cửa, đổi ca, đường ra và phương án gặp lại.
  - [x] I06-B01: trạng thái giờ đón khách, độc lập với ca nghề. [Chi tiết](phases/i06/CONVENIENCE_HOURS_CORE.md).
  - [x] I06-B02: bảng giờ đúng cửa trên cảnh và lối ra an toàn. [Bằng chứng](phases/i06/CONVENIENCE_HOURS_SIGN.md).
  - [x] I06-B03: giờ vào của khách, ngoại lệ ca nghề/giờ lỗi và lối thoát. [Bằng chứng](phases/i06/CONVENIENCE_CUSTOMER_ENTRY.md).
  - [x] I06-B04: biển giờ phục vụ nhà hàng không làm mất luồng nghề/gọi món. [Bằng chứng](phases/i06/RESTAURANT_SERVICE_HOURS.md).
  - [x] I06-B05: giờ tiếp khách văn phòng theo ngày làm việc, qua cuối tuần. [Bằng chứng](phases/i06/OFFICE_VISITOR_HOURS.md).
  - [x] I06-B06: chuyến tàu mô phỏng và lối ra công cộng. [Bằng chứng](phases/i06/DONGZHIMEN_DEMO_DEPARTURES.md).
- [x] I07: kỹ thuật bản thử Tôn Mỹ; quan hệ xã hội và ký ức hai chiều dựa vào hành động.
  - [x] I07-B01: suy ra người quen từ biên nhận bàn giao đúng ca. [Chi tiết](phases/i07/MARKET_ACQUAINTANCE_CORE.md).
  - [x] I07-B02: lời nhắn đúng NPC sau ngày làm, không lặp khi đã đọc. [Bằng chứng](phases/i07/MARKET_ACQUAINTANCE_NOTE.md).
  - [x] I07-B03: giúp lấy một cuộn băng dính hoặc từ chối, không phạt/không thưởng tiền. [Bằng chứng](phases/i07/MARKET_TAPE_FAVOR.md).
- [x] I08: lát cắt cuộc hẹn sau ca ở chợ. Có hẹn, đổi giờ, hủy/từ chối và gặp thật; chưa mở rộng sang café hoặc tụ tập.
  - [x] I08-B01: khung hẹn tự chọn và điều kiện gặp thực. [Chi tiết](phases/i08/MARKET_APPOINTMENT_CORE.md).
  - [x] I08-B02: lưu, đổi giờ, hủy hoặc từ chối trong lời mời thật. [Bằng chứng](phases/i08/MARKET_APPOINTMENT_BOOKING.md).
  - [x] I08-B03: đúng NPC đi tới điểm hẹn và trò chuyện khi gặp. [Bằng chứng](phases/i08/MARKET_APPOINTMENT_MEETING.md).
- [x] I09: lát cắt thời tiết Đông Thành trong bản thử, có âm nền tùy chọn và phản ứng NPC. Chưa mở rộng hiệu ứng qua tất cả các map.
  - [x] I09-B01: quy tắc thời tiết theo mùa và đồng hồ game, không lệch khi tải lại hay chuyển khu ngoài trời. [Hồ sơ](phases/i09/BEIJING_WEATHER.md).
  - [x] I09-B02A: nhãn, tô ánh sáng và mưa ở phố Đông Thành khi bật bản thử; dọn hiệu ứng khi vào nhà. [Bằng chứng](phases/i09/DONGCHENG_WEATHER_VISUAL.md).
  - [x] I09-B02B: âm nền thời tiết tùy chọn, có kiểm thử trình duyệt. [Hồ sơ](phases/i09/DONGCHENG_WEATHER_AUDIO.md).
  - [x] I09-B03: Lý Văn cầm ô đi tới nhà chờ và quay lại khi tạnh. [Hồ sơ](phases/i09/DONGCHENG_RAIN_WALK.md).
- [x] I10: ba lát cắt có điều kiện, lựa chọn và hậu quả trong bản thử Life. Không tuyên bố đã bao phủ mọi tình huống hoặc production.
  - [x] I10-B01: luật và bài đọc sự kiện thẻ chỉ đường, qua engine sự kiện hiện có. [Hồ sơ](phases/i10/LIFE_RAIN_ROUTE_CARD_RULES.md).
  - [x] I10-B02A: lưu nhật ký riêng, khóa ghi, đọc lại vị trí, nhận hiệu ứng một lần. [Hồ sơ](phases/i10/LIFE_RAIN_ROUTE_CARD_SESSION.md).
  - [x] I10-B02B: thẻ thật trong cảnh, đọc/trả lời/bàn giao, hủy và khôi phục phiên qua tải lại. [Hồ sơ](phases/i10/DONGCHENG_ROUTE_CARD_PLAY.md).
  - [x] I10-B03: đơn gấp sau bàn giao H16 ở chợ, xử lý hoặc bỏ qua, không cộng lương.
    - [x] I10-B03A: luật ca, điều kiện đã nhận công và xác nhận H16, tiến trình xác định nhãn. [Hồ sơ](phases/i10/MARKET_URGENT_PARCEL_RULES.md).
    - [x] I10-B03B: vật thể, tương tác thật và kiểm thử tại chợ. [Hồ sơ](phases/i10/MARKET_URGENT_PARCEL_PLAY.md).
  - [x] I10-B04: lỡ chuyến mô phỏng, hỏi giờ chuyến tiếp ở Đông Trực Môn, không thu hay ghi vé.
    - [x] I10-B04A: luật ghim/lỡ chuyến, xác nhận giờ mới và từ chối qua engine sự kiện. [Hồ sơ](phases/i10/DONGZHIMEN_MISSED_DEPARTURE_RULES.md).
    - [x] I10-B04B: bảng và nhân viên thật, lưu phiên/đóng khi rời ga, kiểm thử trình duyệt. [Hồ sơ](phases/i10/DONGZHIMEN_MISSED_DEPARTURE_PLAY.md).
- [x] I11: hoạt động cuối tuần với Marta, đã đạt kỹ thuật trong bản thử Bắc Hải.
  - [x] I11-B01: luật dạo hồ với Marta, giờ mở và vị trí hợp lệ. [Hồ sơ](phases/i11/BEIHAI_WEEKEND_WALK_RULES.md).
  - [x] I11-B02: lời mời, đường đi và điểm hẹn thật trong cảnh, lưu/khôi phục, browser. [Hồ sơ và ảnh](phases/i11/BEIHAI_WEEKEND_PLAY.md).
- [x] I12: nghiệm thu kỹ thuật thế giới sống qua ngày làm/ngày nghỉ, save/reload và browser; phát hành vẫn riêng.
  - [x] I12-B01: hai luồng chuyển ngày ở văn phòng và ga Đông Trực Môn. [Bằng chứng](phases/i12/FRIDAY_SATURDAY.md).
  - [x] I12-B02: cùng hồ sơ đi làm, ngủ ở nhà, tải lại rồi tới Bắc Hải; kiểm tra WebKit và offline theo phạm vi. [Bằng chứng](phases/i12/OFFICE_HOME_BEIHAI.md).
  - [x] I12-B03: hồi quy tương tác NPC, pause/clock, đo frame-time/tài nguyên. [Bằng chứng](phases/i12/REGRESSION_EVIDENCE.md).
  - [x] I12-B04: bắt đầu ca, hội thoại hai NPC, lựa chọn nghề và Lâm qua cửa trong cùng hồ sơ. [Bằng chứng](phases/i12/FACTORY_CORRIDOR.md).

### Phase J: checklist batch

[Đặc tả Complete Life Journey & Daily Activities](phases/j/LIFE_JOURNEY.md). Phụ thuộc H/I; ưu tiên Bắc Kinh, tái sử dụng hệ thống/map và bổ sung địa điểm thiếu. Các batch độc lập chỉ triển khai khi đủ phụ thuộc; J11 là mốc nghiệm thu trước K.

- [x] J01: mua thực phẩm/nguyên liệu bằng ví và túi Life, chọn/cân/đóng gói/thanh toán trong bản thử kỹ thuật. [Nghiệm thu](phases/j01/FRESH_FOOD_GAMEPLAY.md).
  - [x] J01-B01A: quy tắc báo giá mô phỏng và mã giỏ tại sạp chuối; chưa thu tiền. [Đặc tả](phases/j01/BANANA_QUOTE.md).
  - [x] J01-B01B: tính tồn kho chuối, giao dịch nguyên tử và biên nhận trong bộ nhớ. [Hồ sơ](phases/j01/BANANA_INVENTORY.md).
  - [x] J01-B01C: lệnh ghi ví theo khóa hiện có, xác minh vị trí sống sau khóa. [Hồ sơ](phases/j01/WALLET_LOCK.md).
  - [x] J01-B01D: luồng mua chuối thật trong bản thử, giữ dữ liệu hiện có. [Hồ sơ](phases/j01/BEIJING_BANANA_PILOT.md).
  - [x] J01-B02: mở rộng giỏ thực phẩm theo quả và theo khối lượng, giao dịch nhiều món và kiểm chứng.
    - [x] J01-B02A: báo giá giỏ v2 cho chuối, cà chua và gạo; giữ nguyên v1. [Hồ sơ](phases/j01/MIXED_BASKET_V2.md).
    - [x] J01-B02B: nhiều dòng hàng và một lần trừ, khóa ví/biên nhận nguyên tử. [Hồ sơ](phases/j01/MIXED_BASKET_PAYMENT.md).
    - [x] J01-B02C: mua giỏ nhiều món trong bản thử với sạp, cân, đóng gói và quầy thật. [Hồ sơ](phases/j01/BEIJING_MIXED_MARKET_PILOT.md).
  - [x] J01-B03: mở rộng gia vị, trứng/thịt theo vật thể nhận biết được; kiểm tra nước G09 và nghiệm thu toàn J01.
    - [x] J01-B03A: báo giá tỏi v3 và đường đi rổ gia vị. [Hồ sơ](phases/j01/GARLIC_QUOTE.md).
    - [x] J01-B03B: nối ví/túi và biên nhận v3, giữ nguyên lịch sử cũ. [Hồ sơ](phases/j01/GARLIC_WALLET.md).
    - [x] J01-B03C: tỏi chơi được trong giỏ hỗn hợp ở bản thử. [Hồ sơ](phases/j01/GARLIC_SHOPPING_PILOT.md).
    - [x] J01-B03D: khay trứng/tủ thịt có hình, vùng chạm và đường đi riêng; chưa bán. [Hồ sơ](phases/j01/EGG_AND_MEAT_IN_SCENE.md).
    - [x] J01-B03E: từ vựng, đơn vị và báo giá v4. [Hồ sơ](phases/j01/FRESH_FOOD_QUOTE.md).
    - [x] J01-B03F: nối ví/túi và kiểm tra biên nhận v4. [Hồ sơ](phases/j01/FRESH_FOOD_PAYMENT.md).
    - [x] J01-B03G: mua trứng/thịt tại vật thể thật và nghiệm thu mua lương thực J01. [Hồ sơ](phases/j01/FRESH_FOOD_GAMEPLAY.md).
- [x] J02: nấu ăn, bày món, ăn và dọn tại nhà, đã thử vòng đầy đủ trong bản thử Life Bắc Kinh.
  - [x] J02-B01A: công thức, thuật ngữ, bước và vị trí sử dụng bếp. [Hồ sơ](phases/j02/TOMATO_EGG_RECIPE.md).
  - [x] J02-B01B: tiêu hao nguyên liệu đúng một lần và lưu tiến trình món.
    - [x] J02-B01B1: giao dịch trong bộ nhớ, trạng thái và đọc lại. [Hồ sơ](phases/j02/MEAL_TRANSACTION.md).
    - [x] J02-B01B2: khóa ví, thuê căn hộ và xác minh có mặt trước khi ghi. [Hồ sơ](phases/j02/MEAL_WALLET_LOCK.md).
  - [x] J02-B01C: bếp, bàn, dọn và kiểm thử vòng mua → nấu → ăn → dọn.
    - [x] J02-B01C1: các hành động tại vật thể căn hộ và đĩa theo bước. [Hồ sơ](phases/j02/PLAYABLE_HOME_MEAL.md).
    - [x] J02-B01C2: vòng đầy đủ từ chợ tới căn hộ, phản hồi thao tác và nghiệm thu bản thử. [Hồ sơ](phases/j02/MARKET_TO_MEAL_JOURNEY.md).
- [x] J03: sinh hoạt cá nhân, thay đồ, tắm/giặt/ngủ trong bản thử Life Bắc Kinh.
  - [x] J03-B01A: chọn bộ đồ đã có mà không ghi đè hồ sơ. [Hồ sơ](phases/j03/WARDROBE_SAVE.md).
  - [x] J03-B01B: tủ quần áo thực tế với thay đồ an toàn trong bản thử căn hộ. [Hồ sơ](phases/j03/WARDROBE_IN_APARTMENT.md).
  - [x] J03-B02: vệ sinh/tắm ở khu riêng và bảo toàn đồng hồ, tiến trình căn hộ.
    - [x] J03-B02A: thời lượng và kiểm tra ranh giới thuê. [Hồ sơ](phases/j03/CARE_CLOCK.md).
    - [x] J03-B02B: cửa riêng, đồng hồ và kiểm tra có mặt trong bản thử. [Hồ sơ](phases/j03/PRIVATE_HOME_CARE.md).
  - [x] J03-B03: giặt/phơi đồ và thời gian tùy chọn trong căn hộ thử.
    - [x] J03-B03A: quy tắc giặt/phơi và thời gian dưới cùng lượt thuê. [Hồ sơ](phases/j03/LAUNDRY_CLOCK.md).
    - [x] J03-B03B: vật thể giặt/phơi, ghi đồng hồ và kiểm thử trình duyệt. [Hồ sơ](phases/j03/LAUNDRY_IN_APARTMENT.md).
  - [x] J03-B04: vòng sinh hoạt cùng một hồ sơ, gồm nghỉ và thức dậy. [Hồ sơ](phases/j03/EVENING_TO_MORNING.md).
- [x] J04: dọn dẹp, sửa chữa và trang trí nhà, giữ collision/đường đi/save trong bản thử. [Kiểm chứng](phases/j04/HOME_MAINTENANCE_JOURNEY.md).
  - [x] J04-B01A: hai vị trí đặt chậu an toàn theo lưới căn hộ. [Hồ sơ](phases/j04/SAFE_PLANT_PLACEMENT.md).
  - [x] J04-B01B: quyền sở hữu, một lần mua, di chuyển/tháo chậu và tải lại trong cơ chế lưu.
    - [x] J04-B01B1: nhật ký mua/dời/cất chậu trong bộ nhớ. [Hồ sơ](phases/j04/PLANT_OWNERSHIP.md).
    - [x] J04-B01B2: khóa ví, quyền thuê và kiểm tra có mặt trong tầng ghi. [Hồ sơ](phases/j04/PLANT_WALLET_LOCK.md).
  - [x] J04-B01C: chậu hiện trong cảnh và thao tác đặt qua trình duyệt. [Hồ sơ](phases/j04/PLANT_IN_APARTMENT.md).
  - [x] J04-B02: dọn tùy chọn tại bàn thật, bảo toàn bữa ăn. [Hồ sơ](phases/j04/WIPE_THE_TABLE.md).
  - [x] J04-B03: sửa vỏ đệm ghế sofa thật, lưu trạng thái và giữ nguyên collision. [Hồ sơ](phases/j04/SOFA_REPAIR.md).
  - [x] J04-B04: kiểm chứng chậu cây, dọn bàn, sửa ghế và bữa ăn trong một lượt chơi.
- [x] J05: nhà hàng, café và quán ăn tối riêng không cồn; gặp bạn, gọi món, ăn/uống, trò chuyện và thanh toán Life trong bản thử Bắc Kinh.
  - [x] J05-B01: bữa solo ở nhà hàng thật; ví Life trả một lần; tải lại vẫn có biên lai, ví Travel và v7 không đổi.
    - [x] J05-B01A: trạng thái khách solo, ghi khoản thanh toán Life một lần và phục hồi hóa đơn đang ghi dở. [Hồ sơ](phases/j05/SOLO_DINING_SETTLEMENT.md).
    - [x] J05-B01B: nối tương tác ghế thật, món ăn, bảng thao tác gọn và xác minh liền mạch trên trình duyệt. [Hồ sơ](phases/j05/SOLO_DINING_BROWSER.md).
  - [x] J05-B02: hẹn bạn nếu đồng ý; ngồi cùng, trò chuyện và ghi nhận kết quả thật.
    - [x] J05-B02A: lời mời sau cuộc gặp I08 thật; nhận, từ chối hoặc hủy ngay tại chợ. [Hồ sơ](phases/j05/DINNER_INVITATION.md).
    - [x] J05-B02B: đón bạn cạnh ghế đối diện bàn 1 đúng giờ và trò chuyện trong cảnh. [Hồ sơ](phases/j05/DINNER_COMPANION.md).
    - [x] J05-B02C: ngồi cùng bạn và ghi nhận bữa ăn dựa trên hành động và biên lai đã xác minh.
      - [x] J05-B02C1: kiểm chứng đủ điều kiện và lưu ký ức đúng một lần, không tính thêm. [Hồ sơ](phases/j05/DINNER_MEMORY_PROOF.md).
      - [x] J05-B02C2: nối tư thế ngồi, hội thoại, biên lai và câu chào ở chợ; [kiểm chứng cả lượt chơi](phases/j05/SHARED_DINNER_JOURNEY.md).
  - [x] J05-B03: café Bắc Kinh, dùng lại cơ chế ví Life.
    - [x] J05-B03A: lối vào từ Hutong, quầy pha chế và nội thất; kiểm thử vào, tải lại và ra. [Hồ sơ](phases/j05/BEIJING_CAFE_ROOM.md).
    - [x] J05-B03B: lượt gọi nước và thanh toán café qua ví Life, hóa đơn tách biệt. [Hồ sơ](phases/j05/CAFE_SETTLEMENT.md).
    - [x] J05-B03C: liên kết cả vòng gọi, nhận, uống, thanh toán và tải lại trên trình duyệt. [Hồ sơ](phases/j05/BEIJING_CAFE_JOURNEY.md).
  - [x] J05-B04: phục vụ đồ uống không cồn buổi tối tại café Hutong. [Hồ sơ](phases/j05/EVENING_CAFE.md).
  - [x] J05-B05: đề nghị chia hóa đơn theo món, xác nhận hai phía, chỉ trả tiền phần mình; giữ biên lai.
    - [x] J05-B05A: xác minh và lưu đồng ý/từ chối; đối chiếu đúng khoản trả Life. [Hồ sơ](phases/j05/ITEMIZED_BILL_CONSENT.md).
    - [x] J05-B05B: hiện thỏa thuận và hai khoản món, kiểm chứng xuyên cảnh. [Hồ sơ](phases/j05/ITEMIZED_DINNER_JOURNEY.md).
  - [x] J05-B06: địa điểm ăn tối riêng, có đồ uống không cồn; không bật rượu bia nếu chưa có điều kiện phù hợp cho nhân vật trưởng thành.
    - [x] J05-B06A: cửa thật và phòng riêng ở Đông Ngõ, ghi và phục hồi vị trí. [Hồ sơ](phases/j05/EAST_HUTONG_BISTRO.md).
    - [x] J05-B06B: phục vụ đồ uống không cồn, biên lai Life riêng và kiểm thử hết giờ/ra cửa.
      - [x] J05-B06B1: quy tắc dùng chung và menu riêng Đông Ngõ, ngăn nhầm biên lai với café. [Hồ sơ](phases/j05/EAST_HUTONG_BISTRO.md#j05-b06b1--quy-tắc-phục-vụ).
      - [x] J05-B06B2: lưu an toàn, thao tác tại quầy/bàn và kiểm chứng vòng chơi. [Hồ sơ](phases/j05/EAST_HUTONG_BISTRO.md#j05-b06b2--chơi-trọn-lượt-ở-đông-ngõ).
- [x] J06: có hoạt động thể thao chơi được với NPC và dạo công viên trong bản thử Bắc Kinh.
  - [x] J06-B01: tập ba lượt cầu lông với Lâm Ninh; không phí, có giờ và quyền nghỉ, giữ chuyến dạo với Marta. [Hồ sơ](phases/j06/BEIHAI_BADMINTON.md).
- [x] J07: điện thoại trong game, tin nhắn, lời mời, lịch và ghi chú học tập.
  - [x] J07-B01: hộp thư Vương Lệ và lịch hiện hành, dùng dữ liệu Life gốc. [Hồ sơ](phases/j07/LIFE_PHONE.md).
  - [x] J07-B02: phản hồi soạn sẵn, ghi chú và nhắc ôn tập trong game. [Hồ sơ](phases/j07/LIFE_PHONE.md#j07-b02--phản-hồi-và-ghi-chú-ôn-tập).
- [x] J08: gia đình và quan hệ xã hội tự chọn trong bản thử Bắc Kinh; chưa bật nội dung tình cảm hoặc giả định tuổi trưởng thành.
  - [x] J08-B01: thiệp sinh nhật tự nguyện với Tôn Mỹ, ghi nhớ và không phạt khi từ chối. [Hồ sơ](phases/j08/SUN_BIRTHDAY.md).
  - [x] J08-B02: liên lạc tự chọn với người thân hoặc bạn tại căn hộ, không thu dữ liệu liên hệ thật. [Hồ sơ](phases/j08/HOME_CHECKIN.md).
  - [x] J08-B03: giúp Lý Mai ở văn phòng qua tủ hồ sơ thật; từ chối không phạt và ghi nhớ sau tải lại. [Hồ sơ](phases/j08/OFFICE_FRIENDSHIP.md).
- [x] J09: đạt kỹ thuật trong bản thử Bắc Kinh, gồm lương logistics theo kỳ, tiền thuê có thể gia hạn và tiết kiệm mô phỏng; chống giao dịch lặp.
  - [x] J09-B01: tiết kiệm tự nguyện theo tuần và trả lại ví, bảo toàn số tiền và giữ lương/thuê nhà cũ. [Hồ sơ](phases/j09/WEEKLY_SAVINGS.md).
  - [x] J09-B02: nhắc đến hạn và xác nhận gia hạn thuê căn hộ, giữ kỳ cũ và không tự thu. [Hồ sơ](phases/j09/APARTMENT_RENEWAL.md).
  - [x] J09-B03: giữ chỗ cho khoản hoàn tiết kiệm trong các đường ghi ví. [Hồ sơ](phases/j09/WALLET_RETURN_RESERVE.md).
  - [x] J09-B04: nhận gộp theo tuần các ca logistics đã xong và chưa lĩnh; giữ cách lĩnh từng ca. [Hồ sơ](phases/j09/LOGISTICS_WEEKLY_PAY.md).
- [x] J10: đạt kỹ thuật trong bản thử hai nghề Bắc Kinh; cốt truyện và gợi ý dựa vào hồ sơ, không khóa khám phá.
  - [x] J10-B01: tuyến mở đầu và cột mốc có bằng chứng cho logistics và văn phòng; giữ tự do khám phá. [Hồ sơ](phases/j10/PROFILE_STORY_PLAN.md).
  - [x] J10-B02: đổi mục tiêu có xác nhận; giữ nghề, cảnh và cột mốc khi đổi lựa chọn. [Hồ sơ](phases/j10/CHANGE_LIFE_GOAL.md).
  - [x] J10-B03: lựa chọn sau ca H20 dẫn đến hai vị trí ôn thực tế và lưu đúng câu đã chốt. [Hồ sơ](phases/j10/OFFICE_STORY_REVIEW.md).
  - [x] J10-B04: đổi nghề có lựa chọn, giữ tiến độ và bảo vệ ca đang dang dở. [Hồ sơ](phases/j10/SAFE_CAREER_SWITCH.md).
- [ ] J11: nghiệm thu hành trình Life nhiều ngày/tuần, ít nhất hai vai trò, ngày nghỉ và save/offline.
  - [x] J11-B01: hồ sơ logistics mới, đi tới chợ, hai ca có lương thật trong game. [Hồ sơ](phases/j11/FRESH_LOGISTICS.md).
  - [x] J11-B02: hồ sơ lễ tân mới, thu nhập, chỗ nghỉ và tiếp tục qua ngày sau/offline. [Hồ sơ](phases/j11/FRESH_HOSPITALITY.md).
  - [x] J11-B03: chơi đủ năm ca logistics từ hồ sơ mới và nhận đúng công tuần đã kết thúc. [Hồ sơ](phases/j11/FIRST_WEEK_PAYROLL.md).
  - [x] J11-B04: hồ sơ lễ tân tới cuối tuần và ra Bắc Hải chơi hoặc nghỉ theo lựa chọn. [Hồ sơ](phases/j11/HOSPITALITY_WEEKEND.md).
  - [x] J11-B05: đi làm bảy ca, mua nguyên liệu, thuê căn hộ, nấu/dọn bữa đầu và giữ tiến độ sau tải lại. [Hồ sơ](phases/j11/FRESH_FIRST_APARTMENT_MEAL.md).
  - [x] J11-B06: tải lại căn hộ hai lần khi mất mạng và một lần sau khi kết nối lại, giữ nguyên ví và hồ sơ. [Hồ sơ](phases/j11/APARTMENT_OFFLINE_RECOVERY.md).
  - [x] J11-B07: chuẩn bị gói local đúng mốc, video hai tuyến và đối chiếu phạm vi đã/chưa xác minh. [Hồ sơ](phases/j11/ACCEPTANCE_REVIEW.md).
  - [x] J11-B08: tải lại trước khi xác nhận và sau khi trả; ví không trừ sớm và biên nhận không lặp. [Hồ sơ](phases/j11/INTERRUPTED_MARKET_CHECKOUT.md).
  - [x] J11-B09: đi qua hai kỳ lương logistics liên tiếp bằng cùng một hồ sơ mới. [Hồ sơ](phases/j11/TWO_PAYROLL_WEEKS.md).
  - [x] J11-B10: tải lại khi đang làm và mang thiệp, chỉ trao một lần. [Hồ sơ](phases/j11/FRESH_BIRTHDAY_RECOVERY.md).
  - [x] J11-B11: từ tiền công thực tế đến gia hạn kỳ thuê căn hộ trên cùng hồ sơ. [Hồ sơ](phases/j11/EARNED_RENT_RENEWAL.md).
