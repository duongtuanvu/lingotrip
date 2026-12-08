# RPG03-B01 — bus nội bộ và PRNG

Bus truyền 19 loại event theo contract: vào/ra khu, gặp/chạm NPC, dừng, nhặt/giao đồ, đúng/sai/lặp lỗi, nhiệm vụ, vật mới, quan hệ, đồng hồ/thời tiết, ôn, đánh giá và cờ truyện. Consumer có thể nhận một loại hoặc mọi event và lọc bản đồ. Scope đặt khi tạo phiên, không chấp nhận world ngoài hành trình. Ghi hướng tick đơn điệu và sequence; payload không lưu lời giải tự do. Lịch sử mặc định 96, tối đa 512; dedupe trong cửa sổ giữ lại, không dùng thay bằng chứng thưởng bền vững. Sự kiện đệ quy vào hàng FIFO và có giới hạn mỗi đợt; lỗi của subscriber không chặn listener khác.

Seed và trạng thái PRNG snapshot v1 không đọc Date hay Math.random. Seed giống nhau và input cùng thứ tự cho trace giống nhau. PRNG này không phục vụ bảo mật. Event snapshot là dữ liệu thuần, không lưu callback, UI hoặc dữ liệu ngân hàng.
