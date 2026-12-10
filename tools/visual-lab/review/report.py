"""Summarize browser observations without recalculating file sizes."""
import json
from pathlib import Path
from statistics import median
P=Path(__file__).resolve().parent
r=json.loads((P/'results.json').read_text())
samples=r['trials']
assert len(samples)==6
assert len([t for t in samples if t['id']=='desktop'])==3
assert len([t for t in samples if t['id']=='mobile375'])==3
first=samples[0]
other=[url for t in samples for url in t['external'] if url.startswith(('http://','https://'))]
assert not other, other
lines=[
    '# E1 Visual Design Lab · hiệu năng sơ bộ',
    '',
    f"Bản dựng local: `{Path(r['stage']).name}`, `{r['labBundles'][0]}`. SHA-256 của cây `dist` (đường dẫn đã sắp thứ tự + NUL + nội dung từng tệp): `{r['distSha256']}`. Đây là fingerprint bản dựng local, **không phải commit**.",
    '',
    f"Chromium {r['chromium']} headless, Playwright 1.56.1, Phaser Canvas, Linux {r['host']['kernel']} x64, máy cloud báo CPU {r['host']['cpu']}, {r['host']['availableParallelism']} luồng khả dụng và {r['host']['memTotalBytes']/2**30:.2f} GiB RAM nhìn thấy. Không khóa tải máy hay xác minh GPU độc lập.",
    '',
    'Desktop 1.024×768, DPR 1; mô phỏng Pixel 7 375×812, DPR 2,625, touch enabled. Cả hai dùng cùng đầu vào phím thật của Playwright để so sánh tải render, không đo độ trễ chạm. Ba context mới cho mỗi profile, HTTP cache tắt, tải bản build qua loopback cổng ngẫu nhiên với HTTP không nén, mở phong cách Cozy rồi đổi Premium. Sau đó lần lượt vào Phố → Phòng khách → Khu căn hộ → Café → Workplace → Store. Mỗi phòng lấy mẫu sáu nhịp phím mũi tên đối xứng, mỗi nhịp 300 ms; yêu cầu tối thiểu 20 khoảng lấy mẫu có tọa độ nhân vật thay đổi.',
    '',
    '## Khoảng thời gian giữa các callback rAF khi đang đi',
    '',
    'Đơn vị ms. Mỗi ô là trung vị của ba kết quả p50/p95 từng lượt; n là khoảng số mẫu chuyển động/lượt. Các mẫu chặn va chạm hoặc mất chuyển động không bị lẫn vào nhóm này; nhóm toàn bộ thời gian giữ phím có trong JSON. rAF đo nhịp callback của trình duyệt; không chứng minh FPS xuất ra màn hình, CPU/GPU frame cost hay độ trễ đầu vào.',
    '',
    '| Phòng | Desktop p50 / p95 | n Desktop | 375 mô phỏng p50 / p95 | n mô phỏng |',
    '|---|---:|---:|---:|---:|',
]
for room in first['rooms']:
    columns=[]
    for label in ('desktop','mobile375'):
        frames=[e['rooms'][room]['movingFrames'] for e in samples if e['id']==label]
        ns=[v['n'] for v in frames]
        columns.extend([f"{median(v['p50Ms'] for v in frames):.1f} / {median(v['p95Ms'] for v in frames):.1f}", f"{min(ns)}–{max(ns)}"])
    lines.append(f'| {room} | '+ ' | '.join(columns)+' |')
all_p95 = [
    v["movingFrames"]["p95Ms"]
    for trial in samples for v in trial["rooms"].values()
]
lines += [
    '',
    f"P95 từng lượt trải từ {min(all_p95):.1f} đến {max(all_p95):.1f} ms. Không bỏ lượt chậm; tải máy cloud không cố định.",
    '',
    '## Lượt tải và dung lượng tăng thêm',
    '',
    'Dùng Resource Timing của Chromium. Chi phí của phòng là phần mới được tải **trong thứ tự thử ở trên**, không phải chi phí standalone từ trình duyệt trắng. Cột body là `encodedBodySize`; cột transfer là `transferSize` của Chromium, có ước tính overhead, không phải packet capture. Không dùng tải loopback để suy ra thời gian tải mạng thực tế.',
    '',
    '| Pha | Lượt tài nguyên | Body (byte) | Transfer ước tính (byte) |',
    '|---|---:|---:|---:|',
]
metrics=[('Cold load Cozy','coldInitial'),('Bật Premium','premiumActivation')]+[(k,k) for k in first['rooms']]
for label,key in metrics:
    def scope(row):
        return row[key] if key in row else row['rooms'][key]['networkIncrement']
    cells=[]
    for field in ('requests','encodedBodyBytes','transferEstimateBytes'):
        vals=[scope(row)[field] for row in samples]
        cells.append(f"{min(vals):,}" if min(vals)==max(vals) else f"{min(vals):,}–{max(vals):,}")
    lines.append(f"| {label} | {' | '.join(cells)} |")
lines += [
    '',
    'Không quan sát request HTTP(S) ra ngoài loopback. Playwright có phát sự kiện `blob:` nội bộ khi giải mã texture; đó không phải lượt truyền mạng và không được tính vào bảng trên. Stage này chưa kiểm thử thiết bị thật, iOS/Android PWA, tải mạng, pin, hoặc GPU/soak. Không dùng bảng này làm bằng chứng phát hành hay thay cho Gate 1.',
    '',
    'Tái lập: `CHROMIUM_BIN=/path/to/chromium node bench.mjs <built-stage> results.json`, sau đó chạy `python report.py`. Script không thay đổi source Lab.',
]
(P/'PERFORMANCE_REPORT.md').write_text('\n'.join(lines)+'\n')
