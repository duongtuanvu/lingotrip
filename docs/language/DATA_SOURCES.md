# Source Registry (L1)

Metadata ở `packages/language/sources.ts`. Nguồn và version được kiểm tra cấp trường, không chỉ theo ngôn ngữ. Dữ liệu test nội bộ không có quyền xuất bản. Nguồn chính thức về thang trình độ không tự động chứng minh cấp độ của một bài cụ thể.

- Anh: [Princeton WordNet](https://wordnet.princeton.edu/license-and-commercial-use) cho nghĩa liên hệ và từ loại đã giới hạn; [Cambridge](https://dictionary.cambridge.org/) chỉ tham khảo, không import. Oxford chưa đánh giá quyền.
- Trung: [MDBG/CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), phiên bản 2026-12-07, chỉ scope chữ/phiên âm. GF và HSK xem CURRICULUM.
- Hàn: [Korean Basic Dictionary](https://krdict.korean.go.kr/) và [chuẩn NIKL](https://www.korean.go.kr/front/etcData/etcDataView.do?etc_seq=657&mn_id=216&pageIndex=1) là nguồn chính thức; khóa import khi chưa xác định bản dữ liệu, license hoặc phạm vi quyền tiếng Việt/audio.
- JMdict, KANJIDIC, Wiktionary, Tatoeba và UniMorph chưa được cấp quyền qua registry; không tự lấy dữ liệu.
