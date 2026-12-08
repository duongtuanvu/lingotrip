# Kiểm thử RPG04-B01

Unit: chuẩn hóa chương trình, loop/node unreachable/tài nguyên lỗi, không sửa portal, actor dùng trước spawn, sai map/cooldown/bận; đi nhánh sau thao tác/câu đúng, receipt/cleanup một lần; restore trong lúc đợi, từ chối nhật ký/định nghĩa không hợp lệ. Chưa có E2E của declarative event vì adapter ở B02, không dùng unit để tuyên bố cảnh pilot mới đã chạy.

Local: lint, format, validate, typecheck/build và 91 unit tests PASS (4 bài mới).

## B02

Unit: trigger theo prop đúng và không chạy khi bận, lưu/khôi phục node chờ, xóa actor sau khi xem và cancel khi rời chợ. E2E desktop/375 px: bàn thử → đóng bảng → thẻ xuất hiện → tải lại → chạm thẻ trên canvas → thẻ biến mất, cổng vẫn hoạt động. Không dùng ảnh giả lập để tuyên bố thiết bị thật.
