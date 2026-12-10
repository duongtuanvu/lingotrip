# J08-B01 · Thiệp sinh nhật cho Tôn Mỹ

Trong bản thử Life Bắc Kinh, bật `life-clock=preview&life-friendship=preview` và dùng hồ sơ logistics đã thực sự bàn giao hàng và nhận công trước ngày hiện tại. Đến Tôn Mỹ tại chợ để nghe đề nghị làm thiệp. Có thể từ chối; lựa chọn này không làm mất tiền, vật phẩm, điểm học hay cơ hội kiếm việc.

Nếu đồng ý, đi qua lối chợ đến bàn thiệp, chọn lời chúc **生日快乐！** (Shēngrì kuàilè! · Chúc mừng sinh nhật!), rồi quay lại trao tận tay Tôn Mỹ. Tấm thiệp thuộc riêng sự kiện này, không phát thêm vật phẩm hay thay ví. Tôn Mỹ nhớ lời chúc khi bạn quay lại hoặc tải lại, không mời làm lại một tấm thiệp nữa.

Bàn có hình dạng và va chạm riêng trong bản thử; đường đến Tôn Mỹ, cửa và các điểm tương tác có sẵn vẫn dùng được. Trạng thái được ràng buộc vào bằng chứng I07 và vị trí hiện thời; không gửi dữ liệu hay liên hệ thật. Đây là tình bạn tự chọn, chưa gồm nhánh gia đình hoặc các hồ sơ nghề khác và chưa nghiệm thu production.

## Kiểm thử

20 Node (luật, tọa độ hai bố cục chợ và hồi quy ký ức), build/TypeScript, ESLint, Prettier. 10 Chromium desktop/375 px và 5 WPE WebKit Linux 375 px đạt qua thao tác thật từ Tôn Mỹ tới bàn thiệp, quay lại trao, tải lại còn lời cảm ơn, từ chối hoặc thiếu điều kiện thì không tiến triển. Bản lưu khác không đổi. Kiểm thử mobile là giả lập; chưa thử máy thật.

[Ảnh bàn làm thiệp ở 375 px](sun-birthday-card-mobile.webp).
