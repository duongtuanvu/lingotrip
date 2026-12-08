# Tiến độ RPG03

- B01: nhánh `feature/rpg03-b01-typed-event-bus`, bus và replay seed có unit test, chưa gắn vào canvas hay điểm học. Kiểm tra CI/merge trước khi chuyển B02.
- B02: tách từ main sau merge; nối một số event có ý nghĩa (vào/ra khu, nhặt/giao túi, hoàn thành quest), snapshot world/player/learning có scope, kiểm thử cleanup và không phát mỗi frame.
