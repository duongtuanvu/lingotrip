# ERD nền tảng

```mermaid
erDiagram
  GUEST_SESSIONS ||--o| GUEST_PROFILES : owns
  GUEST_SESSIONS {
    string token_hash PK
    int expires_at
  }
  GUEST_PROFILES {
    string owner_hash PK,FK
    int revision
    string snapshot
  }
```

Client không cung cấp ID chủ dữ liệu; quyền lấy từ cookie.
