# UX09-B10 · Kiểm tra khả năng chạy WebKit trên máy cloud

**Kết quả tại thời điểm UX09-B10: BLOCKED.** Bản WebKit 26.0 (2215) hiện đã chạy được; xem [kiểm tra phục hồi bộ nhớ đệm](WEBKIT_OFFLINE_RECOVERY.md) và [smoke di chuyển trong sân bay](WEBKIT_GAMEPLAY_SMOKE.md) để biết các kết quả mới hơn.
Không thay đổi app, dependency, CI hay production. Batch không khởi chạy
browser mới. Lỗi launch là từ lần kiểm tra trước đó; kiểm tra ELF, thư viện
và kết nối kho gói là kết quả đo trong batch này.

## Hai nguyên nhân độc lập

Host chạy Debian GNU/Linux 13.7 (trixie), amd64. Playwright 1.56.1 chọn
WebKit 26.0 revision 2215 cho cấu hình này.

1. Bản cache r2215 **không hoàn chỉnh**. Log tải trước đây ghi đã truyền
   đến 100% (88,1 MiB), nhưng không có marker `INSTALLATION_COMPLETE`.
   `readelf -d` trên `minibrowser-wpe/lib/libWPEWebKit-2.0.so.1.7.0`
   báo bảng section và dynamic segment vượt EOF. File chỉ dài **66.355.200
   byte** trong khi từ ELF header, `PT_DYNAMIC` kết thúc ở **124.796.304**
   và bảng section ở **125.204.976**. Đường dẫn SONAME
   `libWPEWebKit-2.0.so.1` trong bundle cũng không có. Không thể sửa
   file bị cắt bằng symlink.
2. Host **thiếu thư viện runtime**. Với đường dẫn lib đúng của từng
   bundle, `ldd` nhận ra WebKitGTK 6.0 và JavaScriptCoreGTK 6.0 đi kèm.
   Nhánh GTK vẫn không resolve GTK4, Graphene và WOFF2. Nhánh WPE không
   resolve backend FDO, libwpe và WOFF2 của host, ngoài SONAME WPE WebKit
   bị thiếu ở mục 1. WebKitGTK 4.1 có sẵn là ABI khác, không phải
   bản thay thế cho 6.0.

| Thư viện không resolve | Nguồn dự kiến trên host hỗ trợ |
| --- | --- |
| `libgtk-4.so.1` | [Debian trixie: libgtk-4-1](https://packages.debian.org/trixie/amd64/libgtk-4-1/filelist) |
| `libgraphene-1.0.so.0` | [Debian trixie: libgraphene-1.0-0](https://packages.debian.org/trixie/amd64/libgraphene-1.0-0/filelist) |
| `libwoff2dec.so.1.0.2` | [Debian trixie: libwoff1](https://packages.debian.org/trixie/amd64/libwoff1/filelist) |
| `libWPEBackend-fdo-1.0.so.1` | [Debian trixie: libwpebackend-fdo-1.0-1](https://packages.debian.org/trixie/amd64/libwpebackend-fdo-1.0-1/filelist) |
| `libwpe-1.0.so.1` | [Debian trixie: libwpe-1.0-1](https://packages.debian.org/trixie/amd64/libwpe-1.0-1/filelist) |
| `libWPEWebKit-2.0.so.1` | Bundle Playwright WebKit r2215 hoàn chỉnh |

Không tìm thấy cache `.deb` phù hợp. Hai lệnh HEAD bình thường tới kho
Debian chính thức timeout trước khi nhận HTTP: `deb.debian.org` (8 giây),
`ftp.debian.org` (5 giây), cùng đường dẫn
`/debian/dists/trixie/InRelease`. Không tải được metadata ký, không
xác minh được checksum gói nào và không cài hoặc giải nén gói nào. Không
dùng quyền quản trị hoặc trộn thư viện từ bản phân phối/bundle khác.

## Cách kiểm tra lại trên máy hỗ trợ

Dùng checkout có lockfile, cache browser **mới**, và
[hướng dẫn Playwright](https://playwright.dev/docs/browsers) trên máy kiểm
thử được cấp quyền cài dependency. Nếu chuẩn bị gói Debian riêng, chỉ dùng
kho đúng distro/kiến trúc và xác minh `InRelease`, hash index và SHA-256
của gói trước khi cài hoặc giải nén.

    npm ci
    export PLAYWRIGHT_BROWSERS_PATH="$(mktemp -d)"
    npx playwright install --with-deps webkit
    node --input-type=module -e 'import { webkit } from "playwright"; const browser = await webkit.launch(); console.log(browser.version()); await browser.close();'

Không chạy các lệnh cài trên host trong batch này. Nếu launch thành công,
bước tiếp theo là smoke app trong WebKit desktop/375 px: mở game, chạm/bấm
NPC, chuyển bản đồ và tải lại vị trí lưu. WebKit Linux hay viewport giả lập
không phải Safari trên iPhone thật.

Lệnh smoke tái lập cho hai cấu hình WebKit đã có tại
[UX09-B22 · WebKit gameplay smoke](WEBKIT_GAMEPLAY_SMOKE.md).
