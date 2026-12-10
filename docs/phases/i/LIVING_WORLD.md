# Phase I — Living World & NPC Simulation

Trạng thái: ENGINEERING_COMPLETE trong bản thử Bắc Kinh. [I01 đạt kỹ thuật trong bản thử](../i01/PREVIEW_ACCEPTANCE.md); I02 hiển thị lịch hai NPC; I03 đạt kỹ thuật trên tuyến nhà máy ↔ Đông Thành trong bản thử; I04 đạt kỹ thuật ba nghề; I05 đạt kỹ thuật một cảnh sân bay; I06 đạt kỹ thuật tại các nơi mẫu; I07 đạt kỹ thuật với Tôn Mỹ; I08–I11 đã có bằng chứng kỹ thuật trong bản thử. [I12](../i12/FACTORY_CORRIDOR.md) đã có bằng chứng ngày làm, ngày nghỉ, hồ sơ lưu, hồi quy NPC và đo Cloud. Không phải nghiệm thu production. Checklist điều phối ở [ROADMAP](../../ROADMAP.md#phase-i-checklist-batch), điểm nối ở [NEXT_ACTION](../../NEXT_ACTION.md). Không ghi đã hoàn thành chỉ vì từng có demo Lab/RPG hoặc có nhiều nhiệm vụ H. Hoàn tất phạm vi H đã cam kết trước I01; công việc I/J độc lập có thể chuẩn bị thiết kế, không mở runtime sai thứ tự.

## Mục tiêu và nền tảng

Thành phố vận hành ngay cả khi người chơi không click NPC: người đi làm, nghỉ trưa, tan ca, đi mua sắm, gặp nhau, nói chuyện và về nhà. Tận dụng đồng hồ G01–G04, ví, lịch, nhà, nghề H, event/quest/registry, renderer và lịch NPC RPG06 (checkpoint #68) nếu phù hợp. Lab đi bộ chỉ là tham chiếu, không phải hệ thống đã tích hợp. Bắc Kinh là vertical slice đầu tiên; không thay Travel hoặc giả định London đã có đầy đủ Life. Giữ save/ID, hỗ trợ offline, không thêm API AI, phí, engine hoặc hạ tầng mới khi chưa được phép.

## I01 — Đồng hồ sống và chu kỳ ngày đêm

- Mở rộng cùng đồng hồ phút game G, không tạo clock thứ hai. Đề xuất tốc độ mặc định thử 1 phút thật = 10 phút game, có chậm/nhanh/tạm dừng và chờ có chủ ý. Cấu hình qua preview và điều chỉnh theo playtest; không tự áp hệ số này thành quyết định bất biến.
- Chỉ tiến khi chơi Life chủ động ở foreground; pause khi tab ẩn, tải map, menu/bài học hoặc hội thoại cần thời gian đọc; khi đóng game không catch-up thời gian thật. Không phạt người học đọc chậm. Giữ nút Chờ 15 phút và nghỉ; báo trước khi bỏ qua ca/sự kiện quan trọng.
- Đồng bộ sáng/trưa/chiều/tối, lịch học/làm, ca đến/đang làm/nghỉ trưa/tan ca/ngày nghỉ. Lịch mẫu có thể dài hơn ca thực hành cũ nhưng phải giữ dữ liệu ca/lương cũ và migration/test biên giờ. Có nhận ca, hoàn thành hoặc bàn giao việc dở dang, kết thúc ca và tự chọn hoạt động; không khóa nhân vật tại nơi làm. Đi muộn/vắng có phản hồi nhẹ, không hard-lock tiến trình.
- Test fake clock độc lập wall time; biên ngày/tuần, pause/resume, đổi tốc độ, reload/offline, tab cạnh tranh, hết ca giữa nhiệm vụ, lương không lặp; day/night nhìn thấy thật trong game.

## I02 — Lịch sinh hoạt NPC

Định nghĩa lịch theo NPC/role, ngày thường/cuối tuần, nơi ở/nơi làm/ăn trưa/nghỉ. Một nguồn world clock và trạng thái thực, không dựng NPC trùng. Có lịch ngoại lệ xác định; NPC nhiệm vụ chính luôn có cách hẹn lại/thay ca/hướng dẫn vị trí. Kiểm tra chuyển hoạt động đúng biên giờ, reload và NPC ngoài ca.

## I03 — Di chuyển NPC giữa các khu vực

Đã xác minh tuyến xưởng ↔ Đông Thành, gồm [hai hướng qua cửa](../i03/FACTORY_NPC_PORTALS.md) và [nhường đường](../i03/FACTORY_NPC_YIELD.md). Không phải nghiệm thu mọi NPC hoặc production.

Pathfinding theo hình học, collision, cửa và tuyến giao thông hiện có; NPC đi bộ, chờ, nhường, ra/vào cửa với animation bám sàn, không trượt hay xuất hiện giữa tường. Mô phỏng ngoài map bằng vị trí/lịch logic nhẹ; chỉ render NPC cần thấy, không tính mọi pixel cả thành phố. Kiểm thử thấy NPC tự đi qua hai khu, không nhân đôi, không chặn đường/cửa lâu, khôi phục sau reload và fallback khi tuyến bị chặn.

## I04 — Hoạt động tại nơi làm việc

Đã xác minh bản thử [nhà máy](../i04/FACTORY_LABEL_WORK.md), [văn phòng](../i04/OFFICE_AGENDA_WORK.md), [logistics](../i04/MARKET_PACKING_WORK.md); giữ các tương tác nghề cũ. Chưa triển khai cho mọi NPC hoặc nghiệm thu production.

Tái sử dụng nghề H và điểm tương tác thực; đồng nghiệp thao tác máy tính, cân, đóng gói, chuyển kiện, tiếp khách, phục vụ, đọc tài liệu hoặc kiểm tra nhãn phù hợp nghề. Player có công việc nhận yêu cầu → thao tác → bàn giao và phản hồi, không chỉ chọn đáp án; NPC tự làm việc ngay cả khi player quan sát. Giữ trạng thái vật thể, animation (đứng/ngồi/gõ/mang/trao đồ), bàn làm việc, nhịp ca, nghỉ và tan ca. Demo ít nhất logistics + văn phòng/dịch vụ; mở rộng các nghề đã có theo khả năng map, ghi rõ phần chưa hỗ trợ.

## I05 — NPC trò chuyện tự nhiên với nhau

Bản thử sân bay đã có [bốn lượt, tham gia tùy chọn](../i05/AIRPORT_OVERHEARD_PREVIEW.md) và [tạm dừng, giảm chuyển động](../i05/AIRPORT_OVERHEARD_PAUSE.md). Chưa mở rộng toàn thành phố hoặc nghiệm thu production.

Hội thoại NPC–NPC và player–NPC có nhiều lượt, đúng thời điểm/địa điểm/tính cách/quan hệ, lời chào/trao đổi công việc/tán gẫu, có đáp lại và kết thúc. NPC quay mặt hoặc cử chỉ hợp lý; không liên tục spam bubble. Player có thể nghe gần, xem chữ đích/pinyin/nghĩa, bật audio có nguồn, tham gia hoặc bỏ qua; chỉ hiện học sâu theo yêu cầu. Nội dung soạn trước, template có ngữ cảnh và biến thể đã kiểm nghĩa; không gọi LLM runtime, không tuyên bố hội thoại vô hạn. Kiểm chứng hai NPC tự bắt đầu, đổi lượt, player tham gia và rời đi.

## I06 — Giờ hoạt động địa điểm

Đã xác minh bản thử [cửa hàng](../i06/CONVENIENCE_CUSTOMER_ENTRY.md), [nhà hàng](../i06/RESTAURANT_SERVICE_HOURS.md), [văn phòng](../i06/OFFICE_VISITOR_HOURS.md) và [ga mô phỏng](../i06/DONGZHIMEN_DEMO_DEPARTURES.md). Không dùng lịch địa điểm ngoài đời hay nghiệm thu production.

Cửa hàng, nhà hàng, công ty, ga và nơi công cộng có giờ phù hợp, biển mở/đóng, NPC đổi ca; báo giờ kế tiếp và phương án thay thế. Không nhốt player trong phòng hay khóa cốt truyện. Kiểm thử đến trước/sau giờ mở cửa, còn khách lúc đóng, save/reload và đường ra.

## I07 — Quan hệ xã hội

Đã xác minh [ký ức gặp lại Tôn Mỹ](../i07/MARKET_ACQUAINTANCE_NOTE.md) và [lựa chọn giúp đỡ hoặc từ chối](../i07/MARKET_TAPE_FAVOR.md) trong bản thử. Không phải nghiệm thu mọi NPC.

Bạn bè, đồng nghiệp, người quen: ký ức theo hành động đã xác minh, tin cậy/mức thân thiết đơn giản, lựa chọn giúp đỡ/từ chối và phản hồi hai chiều. Không cộng quan hệ chỉ vì spam chào hỏi; không áp nhiều chỉ số sinh tồn. Giữ quyền lựa chọn, không ép hẹn hò. Kiểm thử quan hệ đổi theo việc thực và NPC nhớ sau nhiều ngày.

## I08 — Lời mời và hẹn gặp

NPC có thể chủ động rủ ăn trưa, ăn tối, café, tụ tập sau ca; đồng ý/từ chối/đổi giờ, ghi lịch, đi đến địa điểm và thấy NPC đến thật. Lời mời có thời hạn, không nhân đôi, không thu tiền trước xác nhận. I08 chứng minh đặt/hủy/tham gia cuộc hẹn; các hoạt động đầy đủ nhà hàng/quán nhậu/thể thao ở J05/J06.

## I09 — Thời tiết và môi trường động

Mưa, nắng, mây, ánh sáng, âm thanh và hiệu ứng phù hợp giờ/mùa game; có thông báo và một phản ứng NPC/vật thể như trú mưa hoặc dùng ô. Seed ổn định để reload không reroll; không dùng dịch vụ thời tiết thật. Giữ readability, reduced motion, ngân sách pixel/asset và FPS; mưa không biến thành hình overlay nặng.

## I10 — Sự kiện bất ngờ theo ngữ cảnh

Mở rộng event engine RPG thay vì tạo hệ thống song song. Tình huống công việc (đơn gấp, đồng nghiệp vắng), giao thông (lỡ tàu), thời tiết (mưa), nhà ở (hỏng vật dụng), xã hội (sinh nhật, mời ăn), sức khỏe nhẹ, chi phí/tiền thưởng mô phỏng, lễ hội. Điều kiện hợp lý theo giờ/map/quan hệ/nghề, seed/cooldown/giới hạn tần suất, lựa chọn xử lý hoặc bỏ qua, hậu quả rõ và cơ hội sửa sai. Không cưỡng ép event liên tục hay làm mất save/tiền bất ngờ ngoài quy tắc xác nhận. Kiểm thử tái hiện seed, không lặp khi reload, giải quyết và tác động thực vào world.

## I11 — Cuối tuần và ngày nghỉ

Lịch khác ngày làm, NPC rời nơi làm, hoạt động công viên/đi dạo/gặp bạn/mua sắm, lịch lễ hội nhỏ. Player tự chọn nghỉ hoặc chơi; không buộc nhiệm vụ. Một hoạt động cuối tuần phải đi được bằng map thật, có người tham gia và lời thoại phù hợp. Thể thao có tương tác chơi thật ở J06.

## I12 — Nghiệm thu thế giới sống tích hợp

Chơi thật ít nhất một chu kỳ ngày làm + ngày nghỉ ở Bắc Kinh từ hồ sơ Life lưu: đồng hồ chạy/pause, bắt đầu ca, thấy NPC tự đi qua cửa và làm việc, nghe NPC–NPC trò chuyện, nghỉ trưa/tan ca, cửa hàng đổi giờ, nhận hoặc từ chối lời mời, gặp sự kiện có lựa chọn, về nhà/ngủ/reload. Kiểm thử đường đi, giữ ID, save/clock/wallet/quest/Travel, không nhân NPC hay lương. Dùng ảnh/video liên tục từ game thật (không ảnh concept) và báo cáo SHA, test và giới hạn. Chạy desktop + 375/320px/landscape, WebKit khi khả dụng, offline, reduced motion; đo frame time, memory/asset, mật độ NPC trên máy được dùng, không suy thành nghiệm thu thiết bị thật. Chỉ đánh dấu I hoàn tất khi các batch và tích hợp có bằng chứng, không chỉ test unit hoặc nội dung tĩnh.

## Quy tắc chung

Dùng dữ liệu chung, versioned save, khóa hiện có và logic deterministic; tránh nhân hệ thống ví/đồng hồ/event. Tái sử dụng map và art hiện có, thêm map thiếu khi cần, dùng cửa thật, hình học, NPC ID ổn định. Không thêm nghề rỗng hoặc thu phí ngoài game. Tất cả câu ngoại ngữ tự nhiên, đủ chủ-vị/ngữ cảnh, có pinyin khi phù hợp, lời giải rõ và học qua hành động. Đảm bảo không khóa nhiệm vụ quan trọng, luôn có đường lui. Mỗi batch branch/PR/test scoped, chứng minh UI bằng chạy browser; không bypass CI. Gate đồ họa và Production giữ nguyên; quyền merge plan không phải quyền phát hành.
