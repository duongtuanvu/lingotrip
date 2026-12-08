# Mốc hiệu năng

Bản build đầu tách Phaser thành chunk khoảng 335 kB gzip; shell JS khoảng 68 kB gzip. Map P0 tối đa 182 tile, 15 vật thể, nạp SVG cùng origin. Sau lần tải, service worker cache shell và asset để chơi offline. Đây là số từ build report, chưa phải FPS, RAM đỉnh hay thời gian tải trên điện thoại thật.
