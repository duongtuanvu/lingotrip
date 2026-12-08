# Schema

`model.ts` định nghĩa revision có version, loại nội dung, locale, phiên bản chương trình, cấp độ, chủ đề/mục tiêu, register, nguồn cấp trường và payload theo loại. Từ vựng chứa các nghĩa theo ngữ cảnh; phát âm/audio liên kết bằng ID + version. Bài tập/reply hỗ trợ tập đáp án và phân loại. Lesson liên kết điểm NPC/vật thể với revision. Metadata đặc thù không ép chung IPA/Pinyin/Hangul.

`schema.ts` kiểm tra định dạng và tham chiếu pack tại runtime. `lifecycle.ts` mô tả chuyển trạng thái. `legacy.ts` giữ ID cũ khi chuyển sang DRAFT và không tự suy cấp độ. Script inventory có thể xuất bản ghi draft cho các phase sau. Schema không phải bằng chứng nội dung đúng.
