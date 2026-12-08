# Nhập dữ liệu L1

Dùng nguồn đã biết và file tải hợp pháp. Ghim version/checksum SHA-256 → license/scope → UTF-8 nghiêm ngặt → NFC → schema → phát hiện trùng theo ngôn ngữ/locale/lemma/từ loại/nghĩa → lưu DRAFT. Lỗi bất kỳ làm hủy cả batch; chỉnh sửa revision đã tồn tại buộc tạo bản mới; import lại cùng nội dung là no-op.

`node scripts/language-import.ts <json|csv|xml> <dataset> <source-id> <version> <draft-store.json> [sha256]` ghi atomically vào kho cục bộ khi hợp lệ. JSON là mảng revision input. CSV dùng header theo schema, cột payload/mảng/ref dùng JSON. XML giới hạn <language-import>/<record>/<field name="…">; không DTD, namespace, external entity. Với API hợp pháp, tải snapshot ngoại tuyến bằng adapter đã xét quyền rồi dùng cùng pipeline; không có network adapter mặc định. D1 migration 0003 khai báo registry và checkpoint, chưa ghi kho nháp hay tài nguyên production.
