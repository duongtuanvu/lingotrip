# Thiết kế game

Định hướng hiện tại là RPG du lịch, với lát cắt chợ Bắc Kinh và học ngoại ngữ để giải quyết tình huống. Xem [Master Plan](rpg/MASTER_PLAN.md). Phần dưới là luồng hai cảnh nền tảng đã làm trước đây.

Tại Sân ga mùa hạ, gặp Chị Lan, đọc bảng chỉ dẫn, đi qua cổng vào Nhà ga Hoa Giấy rồi quay lại. Mỗi NPC/vật thể có hitbox và vùng tương tác riêng; đi tới gần trước khi bật hội thoại. Nhật ký đếm nơi đã ghé, không cộng XP giả.

```mermaid
stateDiagram-v2
  [*] --> Restore
  Restore --> Explore
  Explore --> Approach
  Approach --> Dialogue
  Approach --> Transition
  Dialogue --> Explore
  Transition --> Explore
```
