# Chuẩn câu cho người học

- Câu hỏi, lời thoại, bản dịch và lời giải phải nêu rõ chủ thể và hành động, không để người mới đoán đại từ, vật đang nói đến hoặc phép tính hỏi gì. Dùng từ ngắn và đúng ngữ cảnh. Có số lượng thì ghi rõ danh từ và lượng từ hoặc đơn vị. Với mã định danh như băng chuyền số 3, ghi rõ vật và nhãn số, không gọi số thứ tự là đơn vị đo.
- Ví dụ tiếng Việt: “Quý khách muốn mua mấy chai nước?” hoặc “Băng chuyền số 3 nằm bên phải sảnh đến.” Tránh “Mấy chai?”, “Ở đâu?” đứng một mình khi đang dạy người mới. Nhãn UI/tên vật thể không phải là câu mẫu; không ép một nút hay nhãn thành câu dài. Không tự chèn chủ ngữ vào bản ghi nguyên văn: nếu câu gốc rút gọn tự nhiên, dùng câu mẫu đầy đủ riêng để dạy.
- Ghi cấu trúc trong `learnerSentences` theo đường dẫn trường và câu thứ mấy (đếm từ 1), trích nguyên chủ ngữ và vị ngữ. Ghi danh từ, số và lượng từ, đơn vị hoặc nhãn số nếu có. Ghi cả lượng từ không viết bằng chữ số khi câu dùng số lượng. Duyệt theo chuẩn viết, không phải quy trình ký.
- Build và Worker chặn phần thiếu cấu trúc, câu cắt dở và số định lượng mà không xác định được danh từ/đơn vị. Đây là kiểm tra cấu trúc và các mốc chữ xuất hiện trong câu, không tự kết luận ngữ pháp, bản dịch hay nội dung đúng. Tiếp tục đối chiếu về nghĩa/ngữ cảnh với nguồn khi soạn.
- Người chơi không thấy các trường kiểm tra hoặc lỗi biên tập. Dữ liệu cũ không bị sửa tự động; chuẩn áp dụng khi đưa bài lên game.

Chạy `node scripts/check-learner-copy.ts <revisions.json>` để tìm cụ thể câu nào cần chỉnh. Thêm `--strict` để dùng làm điều kiện trong bước biên soạn. Lần kiểm kê bài sân bay cũ không viết đè bản đã có: báo câu thiếu chú giải cấu trúc để biên tập lại bằng câu đầy đủ trước phát hành.
