# Bài sân bay: nguồn và quyền theo từng nhóm dữ liệu

Bản được đối chiếu: [PR #7 – 48e6795](https://github.com/duongtuanvu/lingotrip/pull/7). Đây là phiếu bằng chứng; không thay nội dung đã duyệt, không đặt level, không ký duyệt và không thay manifest.

| Trường | Nguồn và phạm vi kiểm được | Chưa xác minh / hành động |
|---|---|---|
| Pinyin của 行李, 行李箱, 转盘 | Registry ghim CC-CEDICT do [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) phát hành, bản 2026-12-07T06:04:36Z. Checkpoint P2 đối chiếu cách đọc nguyên từ trong snapshot, không phải phát âm trong câu. | Giữ ghi công, phiên bản và thông báo sửa đổi nếu phân phối dữ liệu dẫn xuất thuộc [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Không nhập corpus vào game. |
| Bối cảnh nhận hành lý và biển chỉ dẫn | [Trang Đến của Sân bay Quốc tế Thủ đô Bắc Kinh](https://www.bcia.com.cn/lkzndd.html) xác nhận khu nhận hành lý và biển chỉ dẫn. Chỉ dùng để kiểm tra bối cảnh. | Không xem trang công khai là giấy phép sao chép. Không dùng đoạn mô phỏng như chỉ dẫn sân bay thật. |
| Nghĩa tiếng Việt, câu ví dụ, bản dịch, hội thoại và đáp án | Tập bản nháp được soạn trong dự án; CC-CEDICT là từ điển Trung–Anh, không dùng làm bằng chứng cho bản dịch tiếng Việt. | Giữ tách phản hồi thẩm định của chủ dự án và hồ sơ quyền phát hành. Chưa xác nhận đủ nguồn theo trường hoặc ký duyệt quyền. |
| Cấp độ | [GF 0025–2021](https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html) là khung tham chiếu. | Không suy cấp cụ thể từ việc bài nhắm người mới. Điền cấp sau khi đối chiếu chỉ báo, không đổi dữ liệu đã duyệt mà không tạo revision mới. |
| Audio | Không có bản ghi trong bài. | Không sử dụng TTS làm audio mẫu đã duyệt. |

## Điều kiện trước khi đưa vào game

1. Chốt nguồn và quyền cho các phần dự án muốn phân phối. Ghi rõ trường nào dùng từ điển, trường nào là phần biên soạn riêng, không áp một giấy phép cho mọi nội dung một cách mặc định.
2. Hoàn thiện cấp độ và các trường còn thiếu; nếu đổi nội dung, ghi revision mới, rồi kiểm tra lại phần thay đổi.
3. Gắn review quyền và ngôn ngữ đúng digest/phiên bản với người duyệt được đăng ký. Cổng build/API phải chấp nhận revision; không sửa trạng thái bằng tay để đi vòng.
4. Học liệu mới của các cảnh khác vẫn có thể tiếp tục soạn ở nhánh riêng trong khi phần phát hành còn khóa.
