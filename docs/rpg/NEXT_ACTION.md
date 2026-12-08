# Điểm nối phiên

1. Kiểm tra latest main và PR mở. RPG02-B02 (#42) đã merge ở `9ecdd0a`, RPG03-B01 (#43) ở `8c1b55a` sau CI xanh.
2. Xác minh CI và merge `feature/rpg03-b02-gameplay-event-bridges`. Với B02, portal, tương tác, pickup/handoff, học và quest mới có các publisher thật. Không phục hồi event giả từ lịch sử profile.
3. Sau merge tách `feature/rpg04-b01-event-runtime` trực tiếp từ latest main. Định dạng event có version, điều kiện hợp lệ và lifecycle từ đề xuất đến cleanup; action set typed, chặn loop, chuyển sai bản đồ và thưởng lặp. Đừng gộp thư viện sự kiện quy mô lớn vào B01.
4. Sau B01, thêm thư viện event pilot tại chợ và kiểm thử visual một tình huống từ luật có sẵn. Sau đó tiếp tục RPG05 theo roadmap.
