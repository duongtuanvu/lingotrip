# H14-B01: Văn phòng Đông Thành trong chế độ Life

Phạm vi: một nội thất có thể vào, khám phá, lưu vị trí và rời đi. Batch này
không thêm nghề văn phòng, không ghi nhiệm vụ, không trả lương và không
thay đổi luồng Travel.

- Cửa `life-office-door` nằm giữa lối vào ngõ Hutong và khách sạn. Mặt
  tiền có vùng va chạm riêng; cửa bám vào lối đi lát gạch, không tạo vật
  cản thứ hai trên ngưỡng cửa. Khi ra khỏi văn phòng, người chơi đứng ở
  vị trí tiếp cận cửa trên phố Đông Thành.
- Văn phòng dùng cùng phép chiếu với các nội thất Life. Bên trái là góc
  làm việc với màn hình, ghế xoay và tủ hồ sơ. Bên phải có bảng lịch và
  bàn họp, với lối đi vòng qua bàn. Bóng tiếp đất và vùng va chạm dùng
  kích thước của vật thể đã vẽ.
- Hai điểm có thể tương tác là đồng nghiệp Lý Mai
  (`life-office-coworker`) và Bảng lịch phòng họp
  (`life-office-meeting-board`). Hiện chúng chỉ hiển thị tên tại điểm
  tương tác, chưa mở hội thoại nhiệm vụ hay thay đổi lịch.
- Map `beijing-life-office` thuộc Life Trung Quốc, không xuất hiện trong
  Travel hoặc Life Anh. Vị trí trong phòng dùng cùng định dạng lưu
  hiện có; tọa độ rơi vào vật cản được đưa về vị trí có thể di chuyển.

## Xác minh

- Node: kiểm tra nối đường đi tại cửa ngoài, dấu chân vật thể, hành
  trình từ lối vào tới đồng nghiệp và bảng lịch rồi quay lại cửa, đi
  vòng bàn họp, lưu/tải lại và loại tọa độ sai. Chạy thêm kiểm thử căn
  hộ Life để tránh làm hỏng lối vào hiện có.
- Báo cáo kiểm thử trên nền `d1f7377` (#310): build, TypeScript, lược đồ và gói offline đạt; 8/8 Node về văn phòng/căn hộ. 2/2 Chromium desktop và 375 px/DPR3 đi vào bằng cửa thật, tới Lý Mai và bảng lịch, tải lại bên trong rồi ra đúng điểm trên phố. Bản đầu không nhận phần trong suốt ở giữa cửa; bản cuối giới hạn điểm bấm theo đúng khung lối mở, không nhận tường/sàn cạnh cửa. Chưa thử trên điện thoại thật, không deploy.
