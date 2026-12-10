# I12-B04 · Từ lúc bắt đầu ca đến lúc Lâm rời xưởng

Bản thử Life Bắc Kinh; cùng một hồ sơ nghề nhà máy, dùng thao tác giao diện và lối đi đang có. Không tự ghi ca, tiến độ, hoặc tiền bằng test sau bước nạp dữ liệu ban đầu.

1. Bật và tạm dừng đồng hồ trong game ở sảnh sân bay. Chờ đến lúc ca bắt đầu; tiến triển không dựa vào giờ thật của người dùng.
2. Hai NPC có sẵn thay phiên trò chuyện; nhân vật có thể nghe và chọn tham gia. Dùng điểm taxi thật để sang Đông Thành, đi tới cửa xưởng bằng lối bên hông thông được.
3. Gặp Lâm đang làm việc, mở mẫu kiểm tra nhãn, đọc bốn mẫu, thử sửa lỗi báo cáo và gửi báo cáo hợp lệ. Tải lại để xác minh kết quả được giữ, không tạo lương hay ghi Travel.
4. Qua mốc hết ca bằng xác nhận, quan sát Lâm ở điểm nghỉ và đi ra cửa sau giờ nghỉ. Hành vi được quan sát trực tiếp, không dựa vào suy luận từ hồ sơ.

Đối chiếu với [B02](OFFICE_HOME_BEIHAI.md) cho khâu về nhà, ngủ, tải lại và hoạt động cuối tuần, và với [B03](REGRESSION_EVIDENCE.md) cho đa tab, offline, chuyển động/NPC và báo cáo hiệu năng. Phê duyệt production và kiểm tra thiết bị thật vẫn là bước riêng.

## Kết quả

Runtime đã merge [#372](https://github.com/duongtuanvu/lingotrip/pull/372), `0135048`, không thay đổi kể từ #369. Bài kiểm thử kết hợp đạt 2/2 Chromium: 58,1 giây desktop và 56,9 giây viewport 375 px mô phỏng. Cả hai đi qua đúng cửa thật, gửi báo cáo hợp lệ và theo dõi tọa độ của Lâm đến ngưỡng cửa trước khi NPC rời cảnh. Tải lại không tạo thêm hoàn thành và ví/Travel giữ nguyên. Công cụ lưu ảnh tại lúc báo cáo được xác nhận ([desktop](factory-report-desktop.webp), [mobile](factory-report-mobile.webp)).

Bằng chứng B02 và B04 dùng hai hồ sơ mẫu độc lập: B02 là một vòng làm việc → ngủ → ngày nghỉ trên cùng hồ sơ văn phòng; B04 là một vòng ca làm với đối thoại và NPC chuyển cảnh trên cùng hồ sơ nhà máy. B03 xác minh offline, pause, khóa đa tab, giữ ID và tài nguyên; số đo Cloud không phải FPS thiết bị. Không yêu cầu đi qua mọi nghề/ngữ cảnh trong cùng một hồ sơ. Chấp nhận kỹ thuật cho bản thử, không đồng nghĩa production.
