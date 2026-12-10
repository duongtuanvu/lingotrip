# J02-B01B2 · Lưu một bước bữa ăn vào ví Life

Lệnh chỉ chấp nhận căn hộ Đông Thành. Nó dùng thứ tự khóa đồng hồ → ví đã có, đọc đồng hồ đã lưu, kiểm tra đúng mã thuê còn hiệu lực, rồi kiểm tra lại phiên cảnh, người chơi đã đứng yên cạnh đúng vật thể có hiển thị. Kết quả hợp lệ ghi đúng một lần vào phong bì ví Life hiện có. Không ghi clock, Travel hoặc một khóa riêng. Lặp lại bước đã xử lý không ghi thêm.

Các lệnh ví khác phải chừa đủ chỗ trong nhật ký để bữa đang làm có thể hoàn tất. Báo giá thực phẩm cũ, G09 và thuê nhà chạy như trước khi không có bữa đang làm. Không bật bất kỳ quyền dùng trực tiếp nào trên nguyên liệu sống.

Build, typecheck và lint/format theo phạm vi đạt. 64 Node theo phạm vi bao gồm hai lời gọi cùng chờ khóa, giờ thuê hết hạn, sai phiên cảnh, thiếu đồng hồ đã lưu, đọc lại sau ghi và giao dịch khác không chiếm chỗ cần để dọn bữa. Kiểm thử trong Node dùng mô phỏng hàng đợi khóa, chưa phải thử bấm bếp/bàn hoặc Web Locks trình duyệt cho J02.

Bước tiếp theo thêm luồng tại vật thể: sơ chế/nấu ở bếp, bày và ăn tại bàn, quay lại bồn rửa; dùng ly/đĩa và hiệu ứng nhận biết được. Kiểm thử cả hành trình thật trước khi nghiệm thu J02.
