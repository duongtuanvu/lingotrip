# Tài khoản tùy chọn

Không cần đăng nhập để tạo nhân vật, chơi Life/Travel hay dùng dữ liệu cục bộ. Tài khoản không nhập, xóa hoặc đồng bộ bản lưu khách. API tài khoản độc lập với `ALLOW_EXPERIMENTAL_SYNC`.

## API cùng nguồn (/api/v1/auth)

| Thao tác | Yêu cầu | Kết quả |
|---|---|---|
| Kiểm tra phiên | GET /session | `data: {enabled, googleAvailable, user}`, user là null nếu chưa đăng nhập |
| Tạo tài khoản | POST /register, JSON email/password | Cùng câu trả lời cho email mới và email đã có: `data.signInRequired=true`. Đăng nhập riêng; không đổi mật khẩu của tài khoản cũ. |
| Đăng nhập | POST /login, cùng JSON | `data.user: {id, email, emailVerified}` và cookie phiên |
| Đăng xuất | POST /logout | 204; thu hồi phiên trên máy chủ, không xóa sổ cục bộ |
| Google | POST /google/start | `data.url`: trình duyệt mở URL này |
| Google trả về | GET /google/callback | Kiểm tra OIDC; sau khi thành công tạo phiên và quay lại / |

Các POST yêu cầu Origin cùng nguồn. Tên đăng nhập email được bỏ khoảng trắng và chuyển chữ thường, không bỏ dấu chấm hoặc hậu tố +; mật khẩu mới tối thiểu 15 ký tự, không cắt hoặc thay đổi khoảng trắng. Bản này **chưa có gửi mail xác minh hay quên mật khẩu**. Đừng hiển thị email của tài khoản như danh tính đã xác minh nếu `emailVerified=false`.

Google dùng authorization code + PKCE, state gắn trình duyệt một lần (10 phút), nonce, xác minh chữ ký Google, issuer, audience, hạn token và email đã xác minh. D1 định danh Google bằng `sub`, không dựa vào địa chỉ email. Khi hai phương thức có cùng email, đó vẫn là hai tài khoản riêng; không tự gộp và không dùng email làm khóa ngoại.

## Chạy và cấu hình

- D1 hiện có: áp migration `0004_optional_accounts.sql`; không cần thêm database. Với local: `npm run db:local`.
- Worker dùng `nodejs_compat` cho scrypt native. Cookie phiên ngẫu nhiên, HttpOnly, Secure, SameSite=Lax, sống 7 ngày; D1 chỉ giữ hash của token. Môi trường thử trên trình duyệt cần HTTPS hoặc localhost được tin cậy.
- Mặc định tài khoản **tắt** (`AUTH_ENABLED=false`). Muốn thử email/password, đặt `AUTH_ENABLED=true` sau khi áp migration. API khách cũ không đổi.
- Nếu cần Google, đặt `AUTH_ORIGIN` là origin HTTPS chính xác của app (không có dấu / ở cuối), `GOOGLE_CLIENT_ID` là Web client ID. Đặt **secret** `GOOGLE_CLIENT_SECRET` qua Cloudflare Secrets, không ghi vào Git hoặc gửi trong chat. Trong Google Cloud OAuth Web client, khai báo **Authorized redirect URI** bằng `<AUTH_ORIGIN>/api/v1/auth/google/callback`. Khi thiếu cấu hình, Google không được hiển thị là khả dụng; email/password vẫn chạy.
- Kiểm thử: `npm ci && npm run build && npm run test:integration`. Suite dùng Worker và D1 cục bộ; riêng nhà cung cấp Google được mô phỏng. Không gọi Google thật, không kiểm tra tài khoản production. Khi triển khai thật cần thử đăng nhập bằng một tài khoản test sau khi cấu hình redirect/consent.
- Giới hạn thử mật khẩu theo địa chỉ email lẫn IP, và giới hạn bắt đầu Google theo IP. Nếu cần tinh chỉnh hiệu năng, đo CPU scrypt và D1 trên gói Workers đang dùng trước khi phát hành; không hạ mức bảo vệ để vượt hạn mức gói.

## Tích hợp điểm Virtual World

Backend lấy ID qua `accountUser(c)`, từ cookie mà Worker đã xác minh, không tin `userId`, XP, số dư hay danh tính từ frontend. Không công khai email. Tách trạng thái tài khoản khỏi bản lưu guest và khỏi dữ liệu Flashcard. Tính điểm, idempotency, sự kiện đã được server xác thực và quyền hiện tên công khai thuộc module xếp hạng độc lập. Migration tài khoản không thay đổi điểm/tiền trong game.

Tham khảo: [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect), [oauth4webapi](https://github.com/panva/oauth4webapi), [lựa chọn tham số scrypt của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt) và [node:crypto trên Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/).
