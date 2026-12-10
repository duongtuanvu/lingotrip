# J09-B03 · Giữ chỗ hoàn tiết kiệm trong Ví Life

Tiền đã để dành dùng chung sổ với tiền có thể chi. Từ batch này, mỗi khoản 5 CNY còn mở giữ lại một ô giao dịch và 500 fen dư địa trong giới hạn số dư, để một giao dịch cũ như nhận công, trả tiền thuê hoặc mua món không chiếm chỗ hoàn khoản đã để dành. Khi có cả bữa ăn đang dở, giữ đồng thời chỗ của bữa ăn và chỗ trả tiết kiệm.

Cả bảy đường ghi tiền qua cùng kiểm tra trước khi lưu. Không có trao đổi ngoài game, tiền thật, sổ mới hay chỉnh các bút toán cũ. Bản lưu cũ đã vượt giới hạn dự phòng vẫn đọc được nguyên trạng; nếu không còn chỗ ghi, thao tác mới bị từ chối chứ không xóa dữ liệu. Giới hạn vật lý của sổ vẫn là 4.096 mã; không có chức năng cắt bớt sổ.

## Kiểm thử

55 Node theo phạm vi ví, tiết kiệm, thuê căn hộ, bữa ăn và quán; build, TypeScript, ESLint và Prettier. Kiểm thử đặt sổ sát 4.096 mã, đã có khoản để dành, giao dịch lương/chi/gia hạn không chiếm chỗ trả, khoản trả vẫn ghi được, và các bước nấu ăn cùng hoàn tiết kiệm đều có chỗ. 12 ca hồi quy Chromium desktop/375 px DPR 3 và 6 WPE WebKit Linux 375 px trên hai tuyến tiết kiệm/gia hạn. Không có máy thật hay triển khai production.
