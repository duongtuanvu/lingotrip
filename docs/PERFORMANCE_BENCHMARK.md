# Mốc hiệu năng

Bản build đầu tách Phaser thành chunk khoảng 335 kB gzip; shell JS khoảng 68 kB gzip. Map P0 tối đa 182 tile, 15 vật thể, nạp SVG cùng origin. Sau lần tải, service worker cache shell và asset để chơi offline. Đây là số từ build report, chưa phải FPS, RAM đỉnh hay thời gian tải trên điện thoại thật.

Smoke benchmark Chromium headless vào 08/12/2026: 3 lượt từ điều hướng tới khi scene mở xong (trộn lần đầu và lần cache nóng trong cùng context). Trung vị 238 ms ở 1280×720 và 140 ms ở 375×812. Đo 120 khoảng requestAnimationFrame khi đứng yên: p95 lần lượt 16,7 ms và 16,8 ms. Không dùng số này làm SLA, đo mạng WAN hoặc hiệu năng thiết bị thật.
