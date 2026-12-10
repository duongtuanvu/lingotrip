# I03-B04 · Quy tắc chuyển vùng cho cùng một NPC

Bản thử Life Bắc Kinh dùng đồng hồ v1 để xác định khoảng đi ra ngoài của Lâm sau giờ nghỉ: ngày làm việc, 13:00 đến trước 13:30. Ngoài khoảng đó, nơi dự kiến vẫn là phòng kiểm tra. Nếu người chơi quan sát NPC, chỉ chuyển vùng khi NPC thật sự tới điểm đứng của cửa đang mở theo lịch. Đến nhầm cửa, chưa tới, đang tạm dừng hoặc lịch đã đổi sẽ không chuyển. Nếu không quan sát, khi tải cảnh được suy ra vùng từ giờ hiện tại. Giờ hỏng không tạo lần chuyển mới.

B04 chỉ có hàm và test độc lập, không ghi vị trí/giờ riêng, chưa đưa Lâm ra phố trong bản chạy. B05 ghép bước đi, một ID, va chạm, dấu tương tác và nhiệm vụ H15 còn mở trong ca. Không áp dụng Travel/London hoặc bản mặc định.
