# Language Engine

`packages/language` giữ pack, schema, locale, revision và công cụ audit tách khỏi Phaser. Game dùng ID ổn định. Kiểm tra ngôn ngữ không chặn phát hành.

Học liệu tác giả trong repo được đóng gói qua `bundled-content.ts` và manifest bổ sung; build/Worker kiểm tra cấu trúc và tham chiếu. API đọc theo locale/cảnh từ bản deployment. D1 lưu hồ sơ khách khi bật sync; các bảng học liệu cũ giữ để tương thích migration, không cần điền row phê duyệt để học. Không có API ghi học liệu từ trình duyệt.
