"""Generate an evidence summary from finished matching captures only."""
import json
import sys
from pathlib import Path
folder=Path(sys.argv[1])
data=json.loads((folder/"results.json").read_text())
assert len(data["samples"])==6
lines=[
  f"# LingoTrip · So sánh A/B/C · {data['label']}",
  "",
  f"Bản local `{data['build']}`, Chromium {data['browser']}; SHA-256 cây dist `{data['distSha256']}`. Chỉ ghi các tổ hợp đã chạy trên bản này. Không phải SHA commit hoặc kết quả máy thật.",
  "",
  "Đi cùng tuyến: Park → ghế/đèn → sau/trước tán cây → ngày/tối → Phố → bấm cửa thật vào Căn hộ → ngày/tối. Điểm xuất phát và camera cố định khớp giữa A/B/C theo viewport; cặp ảnh trước/sau cây dùng click/tap cố định, chênh lệch tối đa 1 CSS px qua phép chiếu. Ảnh là screenshot trình duyệt từ Phaser, không dựng lại. Bản Park dùng chung một số đạo cụ.",
  "",
  "## Tải và nhịp frame",
  "",
  "Một lượt lạnh/tổ hợp (3 lạnh desktop + 3 lạnh 375 mô phỏng), loopback không nén. Mọi lượt đều boot **Park kiểu B**, mặc định theo flag; cột startup không phải thử lạnh độc lập A/C. Chuyển style A/C đo sau boot, gồm thao tác UI. Increment là số HTTP tài nguyên và encoded body bytes; không phải nén CDN. `data-ready` + canvas + hai rAF làm mốc first playable cục bộ. rAF chỉ lấy lúc tọa độ thay đổi, không phải FPS thật.",
  "",
  "| Profile / style | Park B ready (ms) | Lượt / body byte lạnh | Chuyển style (ms) | Tải thêm khi đổi | Tải thêm khi vào Phố | Tải thêm khi vào Căn hộ | rAF p50 / p95 (ms), n |",
  "|---|---:|---:|---:|---:|---:|---:|---:|",
]
for s in data["samples"]:
  def metric(k):
    v=s[k]; return f'{v["requests"]} / {v["encodedBodyBytes"]:,}'
  frame=s["frames"]
  lines.append(f'| {s["profile"]} / {s["style"]} | {s["firstPlayableMs"]} | {metric("coldToPlayable")} | {s["styleActivationMs"] or "—"} | {metric("styleActivationPath")} | {metric("streetIncrement")} | {metric("apartmentIncrement")} | {frame["p50ms"]:.1f} / {frame["p95ms"]:.1f}, {frame["n"]} |')
lines += ["", "Không suy ra hiệu năng Safari/iPhone/Android thật, GPU, thời lượng pin, mạng hay độ trễ đầu vào. Không đồng nghĩa Gate 1 đã gửi hoặc phê duyệt.", ""]
(folder/"SUMMARY.md").write_text("\n".join(lines))
