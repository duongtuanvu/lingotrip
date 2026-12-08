# RPG03-B01 — bus nội bộ và PRNG

Bus truyền 19 loại event theo contract: vào/ra khu, gặp/chạm NPC, dừng, nhặt/giao đồ, đúng/sai/lặp lỗi, nhiệm vụ, vật mới, quan hệ, đồng hồ/thời tiết, ôn, đánh giá và cờ truyện. Consumer có thể nhận một loại hoặc mọi event và lọc bản đồ. Scope đặt khi tạo phiên, không chấp nhận world ngoài hành trình. Ghi hướng tick đơn điệu và sequence; payload không lưu lời giải tự do. Lịch sử mặc định 96, tối đa 512; dedupe trong cửa sổ giữ lại, không dùng thay bằng chứng thưởng bền vững. Sự kiện đệ quy vào hàng FIFO và có giới hạn mỗi đợt; lỗi của subscriber không chặn listener khác.

Seed và trạng thái PRNG snapshot v1 không đọc Date hay Math.random. Seed giống nhau và input cùng thứ tự cho trace giống nhau. PRNG này không phục vụ bảo mật. Event snapshot là dữ liệu thuần, không lưu callback, UI hoặc dữ liệu ngân hàng.

## B02 — cầu nối gameplay và snapshot

React tạo một bus theo hành trình đang mở. Phaser báo qua cổng (rời/vào), đến gần NPC và tương tác thực sự; không phát sự kiện cho mỗi lần cập nhật vị trí. Cầu nối túi đồ chỉ phát khi lệnh khám phá/nhặt/giao đã đổi trạng thái thành công, lấy ID từ giao dịch, không chạy lại khi restore. Kết thúc tuyến đã chọn phát sự kiện khi phần thưởng/cột mốc đã đạt. Bài nhập câu chỉ gửi ID và kết quả được xác minh, không gửi lời người học nhập; lớp `unknown` và lời chưa tự nhiên không bị tính là sai. Lịch ôn phát khi số mục đến hạn thay đổi và khác 0.

Snapshot nội bộ version 1 tách world (ID, khu trước, tick), player (vị trí) và learning (đến hạn, đúng/sai có căn cứ), cùng history theo phiên. Không đồng bộ, ghi mạng hoặc thay profile/SRS; đổi hành trình/unmount hủy observer và xóa trạng thái phiên. Canvas chỉ mang số thứ tự tổng để kiểm thử tích hợp; không có lịch sử người học trong DOM. RPG04 sẽ dùng bus để kích hoạt sự kiện có điều kiện.
