#!/usr/bin/env python3
"""Audit packaged WebP artwork without writing any replacement asset."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import re
from struct import pack, unpack_from
from time import monotonic

from PIL import Image, features


def chunks(data):
    if (
        len(data) < 12
        or data[:4] != b"RIFF"
        or data[8:12] != b"WEBP"
        or unpack_from("<I", data, 4)[0] + 8 != len(data)
    ):
        raise ValueError("Invalid WebP RIFF container length/signature")
    result = []
    pos = 12
    while pos < len(data):
        if pos + 8 > len(data):
            raise ValueError("Truncated WebP chunk header")
        size = unpack_from("<I", data, pos + 4)[0]
        end = pos + 8 + size
        padded = end + (size % 2)
        if padded > len(data):
            raise ValueError("Truncated WebP chunk payload")
        result.append((data[pos : pos + 4].decode("ascii"), data[pos + 8 : end]))
        pos = padded
    return result


def assemble(records):
    payload = b"WEBP" + b"".join(
        kind.encode("ascii") + pack("<I", len(data)) + data + b"\0" * (len(data) % 2)
        for kind, data in records
    )
    return b"RIFF" + pack("<I", len(payload)) + payload


def digest(data):
    return sha256(data).hexdigest()


def emit(kind, **values):
    print(json.dumps(dict(kind=kind, **values), ensure_ascii=False), flush=True)


def verified_candidate(original, dimensions, name, candidate):
    with Image.open(BytesIO(candidate)) as decoded:
        pixels_same = dimensions == decoded.size and original == decoded.convert("RGBA").tobytes()
    return {
        "strategy": name,
        "candidateBytes": len(candidate),
        "sameDimensionsAndDecodedRGBA": pixels_same,
        "candidateEncodedSha256": digest(candidate),
    }


parser = ArgumentParser(description=__doc__)
parser.add_argument("--dist", type=Path, default=Path("dist"))
parser.add_argument("--build", default="unlabeled")
parser.add_argument(
    "--probe",
    action="append",
    default=[],
    metavar="ARTWORK",
    help="exact relative path under dist/art; at most six files / three million pixels",
)
parser.add_argument(
    "--strategy",
    choices=("alpha", "full", "both"),
    default="alpha",
    help="encoding strategy for explicit probes only; default is alpha-only",
)
args = parser.parse_args()
if len(args.probe) > 6 or len(set(args.probe)) != len(args.probe):
    parser.error("Select at most six distinct explicit probe paths")
dist = args.dist.resolve()
manifest = re.match(
    r'const CACHE="(lingotrip-(?:v2-)?[a-f0-9]+)", FILES=(\[[^\n]+\]);',
    (dist / "sw.js").read_text(encoding="utf-8"),
)
if manifest is None:
    parser.error("Use a built dist with the official generated Service Worker")
routes = json.loads(manifest[2])
if not isinstance(routes, list) or any(not isinstance(route, str) for route in routes):
    parser.error("Invalid precache route list")
if len(routes) != len(set(routes)):
    parser.error("Duplicate precache URLs")
entries = {}
hashes = defaultdict(list)
counts, byte_totals, alpha_headers = Counter(), Counter(), Counter()
alpha_total = 0
for route in routes:
    if not route.startswith("/art/"):
        continue
    relative = PurePosixPath(route.removeprefix("/art/"))
    if relative.is_absolute() or ".." in relative.parts:
        parser.error("Invalid packaged art path")
    full = (dist / "art" / relative).resolve()
    if not full.is_relative_to(dist / "art") or full.suffix not in {".webp", ".svg"}:
        parser.error("Unexpected packaged art type/path")
    data = full.read_bytes()
    sha = digest(data)
    hashes[sha].append(relative.as_posix())
    entry = {"path": relative.as_posix(), "bytes": len(data), "sha256": sha}
    if full.suffix == ".webp":
        records = chunks(data)
        types = [kind for kind, _ in records]
        alpha = next((val for kind, val in records if kind == "ALPH"), b"")
        if alpha:
            alpha_total += len(alpha)
            alpha_headers[alpha[0]] += 1
        with Image.open(BytesIO(data)) as image:
            entry.update(
                format=(
                    "webp-lossless" if "VP8L" in types else
                    "webp-lossy" if "VP8 " in types else "webp-other"
                ),
                dimensions=image.size,
                mode=image.mode,
                chunks=types,
                alphaBytes=len(alpha),
                alphaHeader=alpha[0] if alpha else None,
            )
    else:
        entry["format"] = "svg"
    counts[entry["format"]] += 1
    byte_totals[entry["format"]] += len(data)
    entries[entry["path"]] = (entry, data)

pixels = 0
for key in args.probe:
    if key not in entries:
        parser.error("Probe path was not in the actual precached artwork")
    entry, _ = entries[key]
    if entry.get("chunks") not in (["VP8 "], ["VP8X", "ALPH", "VP8 "]):
        parser.error("Probe supports only simple still VP8 WebP without metadata")
    width, height = entry["dimensions"]
    pixels += width * height
if pixels > 3_000_000:
    parser.error("Explicit probes exceed the three-million-pixel total budget")

emit(
    "inventory",
    build=args.build,
    cache=manifest[1],
    artworkFiles=len(entries),
    artworkBytes=sum(byte_totals.values()),
    counts=counts,
    bytesByType=byte_totals,
    duplicateGroups=[group for group in hashes.values() if len(group) > 1],
    embeddedAlphaBytes=alpha_total,
    embeddedAlphaHeaders=alpha_headers,
    pillow=Image.__version__,
    libwebp=features.version("webp"),
    probePaths=args.probe,
    probePixels=pixels,
    strategy=args.strategy,
)
for entry, _ in sorted(entries.values(), key=lambda value: value[0]["path"]):
    emit("asset", **entry)

qualifying = 0
for key in args.probe:
    entry, encoded = entries[key]
    records = chunks(encoded)
    dims = tuple(entry["dimensions"])
    started = monotonic()
    with Image.open(BytesIO(encoded)) as image:
        rgba = image.convert("RGBA")
    original = rgba.tobytes()
    results = []
    if args.strategy in ("alpha", "both") and entry["alphaBytes"]:
        # Only the ALPH payload changes. VP8 color, VP8X size/flags and every
        # other payload match the original byte-for-byte. No asset is written.
        black = Image.new("RGBA", dims, (0, 0, 0, 255))
        black.putalpha(rgba.getchannel("A"))
        buffer = BytesIO()
        black.save(buffer, "WEBP", method=6, quality=1, alpha_quality=100, exact=True)
        replacement = dict(chunks(buffer.getvalue())).get("ALPH")
        if replacement:
            revised = [(kind, replacement if kind == "ALPH" else val) for kind, val in records]
            candidate = assemble(revised)
            check = verified_candidate(original, dims, "alpha-only", candidate)
            check["nonAlphaChunksUnchanged"] = all(
                before == after
                for before, after in zip(records, chunks(candidate))
                if before[0] != "ALPH"
            )
            results.append(check)
    if args.strategy in ("full", "both"):
        buffer = BytesIO()
        rgba.save(buffer, "WEBP", method=6, quality=100, lossless=True, exact=True)
        results.append(verified_candidate(original, dims, "whole-image-lossless", buffer.getvalue()))
    for check in results:
        check["savedBytes"] = len(encoded) - check["candidateBytes"]
    best_verified = max(
        (
            check["savedBytes"] for check in results
            if check["sameDimensionsAndDecodedRGBA"] and check.get("nonAlphaChunksUnchanged", True)
        ),
        default=0,
    )
    qualifying += max(0, best_verified)
    emit(
        "probe",
        path=key,
        originalBytes=len(encoded),
        originalDecodedRGBASha256=digest(original),
        elapsedMs=round((monotonic() - started) * 1000),
        bestVerifiedPositiveBytes=max(0, best_verified),
        candidates=results,
    )
emit(
    "summary",
    explicitProbes=len(args.probe),
    verifiedPositiveBytes=qualifying,
    reaches20KiB=qualifying >= 20 * 1024,
    imagesModified=0,
)
