# Soạn liên tục, công bố theo nguồn

Gộp dữ liệu theo cụm ngữ cảnh để đối chiếu và kiểm thử. Không cần đợi người dùng duyệt từng batch hay giữ khóa ký. Phản hồi biên tập trước đây được lưu làm lịch sử nhưng không là điều kiện phát hành.

`node scripts/beijing-review-batches.ts` kiểm tra 9 cảnh và các liên kết. Bộ nội dung trước đây ở [phiếu lưu lịch sử](BEIJING_BATCH_REVIEW.md); chưa tự động đưa vào build phát hành. Chỉ đưa bài hoàn chỉnh đã khớp nguồn vào manifest. Không hiển thị nhãn nội bộ với người chơi.

Game vẫn chấm theo đáp án đã xác định từ bài xuất bản, không gọi AI và không kết luận câu chưa biết là sai.
