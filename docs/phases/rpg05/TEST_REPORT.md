# Kiểm thử RPG05-B01

Unit: loại mẫu trùng/không hợp lệ, kiểm tra đích và đơn vị, 50 seed và thứ tự data, scope, mua đúng số/đúng người, tìm đúng instance/giao đúng NPC, sai phiên, đánh giá trợ giúp, đường hoàn thành/hủy/restore, chống nhận thưởng hai lần qua ledger inventory. Fixture không dùng làm số liệu chứng minh 100 biến thể đã vào game.

Local: lint, format, validate, typecheck/build và 98 unit tests PASS (5 ca mới).

## B02

Unit kiểm thử actual game bus và ledger, qua đúng khu trước khi hỏi không được tính, cancel, reload, một bưu thiếp trên khóa thưởng. Playwright desktop và 375 px nhận nhiệm vụ, hỏi đúng NPC, tải lại, đi qua cổng thật, kiểm tra bưu thiếp còn đúng một chiếc sau tải lại. Thiết bị thật: chưa kiểm chứng.

## B03

Kiểm thử có giao dịch nhặt và giao túi thật, kiểm sai instance/người nhận ở core, reload trước khi trả và khóa thưởng một lần. Playwright chạy desktop và 375 px: nói với Tiểu Hà, nhận nhiệm vụ, nhặt, tải lại, trả túi và kiểm tra hành lý. GitHub Actions không là điều kiện merge theo chỉ định người dùng; kiểm thử local vẫn là điều kiện.

## B04

Unit từ chối nhầm kịch bản và chặn thưởng lặp. Playwright desktop/mobile: chọn nhầm quả lê, thử lại, mua đúng hai quả táo và hỏi tổng giá, kiểm đúng một bưu thiếp. Luồng không dùng kết quả bài nhập câu để đánh giá thay cho hội thoại.

## B05

Unit từ chối số lẻ, kiểm tra hàng hữu hạn, số dư chỉ trừ theo giá định nghĩa, mua 1 quả không đủ mục tiêu, mua đúng 2 quả mới hoàn thành. Playwright desktop/mobile: làm nhiệm vụ, mua 1 rồi 2, thấy 3 quả táo, 1 bưu thiếp và 294 CNY trong ví mô phỏng. Không có thanh toán thật.

## B06

Unit tra release thật theo đúng sân bay/Lý Mai và kiểm loại bằng chứng không xác định; Worker Playwright desktop và 375 px thử câu chưa chấm được sau đó phương án thay thế hợp lệ, kiểm nhận đúng một bưu thiếp. Không tuyên bố hỗ trợ thiết bị thật từ giả lập.

## B07

Unit và Playwright desktop/375 px: nhận nhiệm vụ, hỏi nguồn, qua cổng, xác minh chưa nhận thưởng khi mới đến, gặp đúng NPC mới hoàn thành. Người không đúng vai trò không được ghi nhận. Giữ các suite kiểm thử hồi quy hiện hành.

## B08

Unit xác nhận mua đúng hàng, không được giao ở sai map, đúng người nhận, chuyển quyền sở hữu hai quả, không giao lặp. Playwright desktop/375 px nhận nhiệm vụ, mua, qua cổng, giao và kiểm bưu thiếp cùng hành lý. Không có thanh toán thật.

## B09

Playwright khôi phục đúng bản localStorage ở giữa hai lần ghi: chuyển quyền sở hữu táo đã ghi, nhật ký vẫn ở bước chờ giao, bưu thiếp chưa ghi. Tải lại trên desktop/375 px phải khép nhiệm vụ, cấp đúng một bưu thiếp và không lấy thêm táo. Không kiểm thử iPhone thật.

## B10

Unit kiểm tra đúng điểm, sai khu, không nhận bằng chứng cùng phiếu lần hai; Playwright desktop/375 px kiểm tra loại bỏ điểm sai, lấy phiếu đúng, tải lại và lấy phiếu tiếp theo trước khi thưởng.

## B11

Unit kiểm tra nhầm điểm và nhầm cuộc hội thoại không tính, cấp thưởng đúng một lần. Playwright desktop/375 px chạy qua nghe yêu cầu, xem món, tải lại, thử câu chỉ yêu cầu thanh toán, sau đó nói đúng và kiểm tra kho đồ. Không kiểm thử điện thoại thật.

## B12

Unit phân biệt điểm, lời nhắn và câu trả lời đúng. Playwright desktop/375 px kiểm tra đọc lời nhắn, sửa đáp án, tải lại và tìm đúng điểm hẹn. Không kiểm thử điện thoại thật.

## B13

Unit kiểm chứng hai định danh, chỉ chuyển đúng túi và không thưởng lặp. E2E desktop/375 px xem hai túi, tải lại, chọn sai rồi chọn đúng và kiểm bưu thiếp. Không kiểm thử máy thật.

## B14

Unit kiểm tra câu sai, sai điểm đến và đích là Hà Bình. Playwright desktop/375 px thử chọn sai, chọn đúng, tải lại, đi đúng cổng, gặp nhân viên và nhận thưởng. Không kiểm thử máy thật.

## B15 – Kiểm kê kho nhiệm vụ thật

15 định nghĩa trên 5 khu và 12 cơ chế; 8 định nghĩa bắt đầu tại chợ. Unit dùng chính danh mục game: mỗi tuyến được đối chiếu ID và thưởng, thử bằng chứng sai khu hoặc lặp, khôi phục sau từng bước, và chọn theo 256 seed mỗi khu. Seed không tạo thêm tuyến; phép kiểm tra mô hình không thay cho Playwright. Mốc 100 biến thể hợp lệ tại chợ còn thiếu.

## B16

Unit thử đơn vị sai và điểm sai. Playwright desktop/375 px xem cân 750 gam, chọn sai nửa cân, chọn đúng nửa ki-lô-gam, tải lại, kiểm cân hiện 500 gam rồi nhận thưởng.

## B17 – Mốc 100 biến thể

Ma trận unit duyệt hết 135 cặp món và 15 cặp quầy, thử 540 nhãn sai, yêu cầu đúng chuỗi bước và thử lưu/khôi phục theo catalog thật. Playwright chạy hai seed trên desktop và giả lập 375 px, gồm chọn sai, chọn lại, tải lại giữa hai quầy và bàn giao. Không tuyên bố kiểm thử 135 lượt trình duyệt hay thiết bị thật.

## B18

Unit kiểm tra nhãn sai, tương tác sai đối tượng, điều kiện không chạy chồng, phục hồi tọa độ sau khi chuyển và không chạy lại sự kiện đã xong. E2E desktop/375 px chạm vị trí cũ sau tải lại, dán đúng, tải lại lần nữa rồi chạm vị trí mới để bàn giao.

## B19

Unit kiểm thứ tự và hoàn nguyên vật thể, khóa hiệu ứng đã ghi. Playwright desktop/375 px thử bàn giao trước khi nhặt, tìm phiếu, tải lại, giao đúng vị trí rồi tải lại và xác nhận chỉ một biên nhận trong kho. Không kiểm thử thiết bị vật lý.

## B20

Test logic đi hết cả 10 sự kiện và ba chuỗi, thử hủy/mất nhật ký điều kiện, sai câu, sai thứ tự, dọn vật thể và thưởng một lần. Playwright desktop và 375 px chạy trọn cả ba chuỗi, cộng luồng hoãn ngay trong chợ. Nghiệm thu này giới hạn ở chợ; chưa kiểm thử thiết bị vật lý.
