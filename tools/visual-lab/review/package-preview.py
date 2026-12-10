"""Create a deterministic offline-build archive of the isolated Visual Lab."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

STATIC = {".html", ".js", ".css", ".png", ".webp", ".jpg", ".svg", ".woff2"}
PAGES = {"index.html", "studio.html"}
LIMIT = 4 * 1024 * 1024
AUDIO = re.compile(r"assets/(tea|thanks)-[A-Za-z0-9_-]+\.mp3")
AUDIO_SHA256 = {
    "tea": "fc277222fb3cfd2f7018df3fd4d7724eb5035eda9a52fc28ce8decad42370d29",
    "thanks": "4eb8509aa146c4148e2a56249369771be06ee1098e045a0541cfd7aa07bb1fb4",
}


def package(source: Path, output: Path):
    if source.is_symlink() or not source.is_dir():
        raise ValueError("preview output must be a real directory")
    source = source.resolve()
    if output.is_symlink() or source in output.resolve().parents:
        raise ValueError("write the archive outside the browser output")
    files = {}
    raw_total = 0
    for entry in sorted(source.rglob("*")):
        if entry.is_symlink():
            raise ValueError("preview output must not contain symbolic links")
        if entry.is_dir():
            continue
        if not entry.is_file():
            raise ValueError("non-static file in preview output")
        relative = entry.relative_to(source)
        audio = AUDIO.fullmatch(relative.as_posix())
        if (entry.suffix not in STATIC and not audio) or any(p.startswith(".") for p in relative.parts):
            raise ValueError(f"unexpected preview input: {relative}")
        if len(relative.parts) == 1 and entry.name not in PAGES:
            raise ValueError(f"unexpected root artifact: {relative}")
        if len(relative.parts) > 1 and relative.parts[0] != "assets":
            raise ValueError(f"unexpected artifact scope: {relative}")
        script_name = entry.stem.casefold().replace("_", "-")
        if entry.suffix == ".js" and (script_name == "sw" or script_name.startswith("sw-") or "service-worker" in script_name):
            raise ValueError("no service worker allowed in isolated preview")
        raw_total += entry.stat().st_size
        if raw_total > LIMIT:
            raise ValueError("isolated preview exceeds its 4 MiB raw transfer budget")
        raw = entry.read_bytes()
        if audio and hashlib.sha256(raw).hexdigest() != AUDIO_SHA256[audio[1]]:
            raise ValueError(f"unknown audio sample: {relative}")
        files[relative.as_posix()] = raw
    if not PAGES.issubset(files):
        raise ValueError("both Lab and Studio pages are required")
    if sum(map(len, files.values())) > LIMIT:
        raise ValueError("isolated preview exceeds its 4 MiB raw transfer budget")

    manifest = {
        "entryPoints": sorted(PAGES),
        "files": {name: {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
                  for name, data in files.items()},
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in files.items():
            item = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            item.compress_type = ZIP_DEFLATED
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compresslevel=9)
    with ZipFile(output) as archive:
        if archive.testzip() is not None or set(archive.namelist()) != set(files):
            raise ValueError("preview archive integrity failed")
    manifest["archiveBytes"] = output.stat().st_size
    manifest["archiveSha256"] = hashlib.sha256(output.read_bytes()).hexdigest()
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("preview_output", type=Path)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    print(json.dumps(package(args.preview_output, args.archive), indent=2))
