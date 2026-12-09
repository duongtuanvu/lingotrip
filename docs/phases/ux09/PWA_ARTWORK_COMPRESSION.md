# UX09-B28 · Pixel-exact compression audit of PWA artwork

**Audit complete. Five of five pixel-exact probes passed; 9,466 B potential savings fell below the 20 KiB threshold. No artwork changes.**

## Scope and provenance

Branch baseline `e80155285ba778af76f087ba6c93ffbb9ec63198` (#179). The audited artwork is unchanged from the packaged `lingotrip-cf62a117d9dc28` snapshot used in the #175 PWA traffic measurement. All **119** precached artwork files had identical SHA-256 in source and the audited package. This is a static-art audit, not a new #179 app build, runtime change or production measurement.

B25 observed 5,169,793 body bytes from a fresh local origin visit through first game draw. Here, the 119 precached artwork files account for **2,895,832 file bytes** before any HTTP-level behavior. That is inventory only and is not the estimated saving.

| Packaged artwork | Files | Bytes |
| --- | ---: | ---: |
| SVG | 67 | 62,066 |
| WebP | 52 | 2,833,766 |
| Exact duplicate content groups (SHA-256) | 0 | — |

All 52 WebPs carry lossy VP8 color, not VP8L. **40** also carry a separate WebP ALPH chunk (692,921 bytes total); each existing alpha payload already uses WebP's compressed alpha coding (header `0x01`). Do not assume a complete lossless re-encode is smaller. No guarantee is inferred from looking visually similar. SVG transformations are outside the exact-decoded-pixel probe because a finite raster test would not prove equivalence across display scales and renderers.

## Reproducible checks

`scripts/audit-pwa-artwork-compression.py` is a read-only local tool using the existing Pillow **13.0.0** / libwebp **1.6.0** installation. It reads the packaged precache list, validates paths and RIFF boundaries, and records byte counts, SHA-256, image dimensions, mode, and alpha/chunk layout. Metadata-only is the default. It does not fetch, install dependencies, or change the Service Worker. Static verification compiled the script, matched all source/package hashes and rejected out-of-scope, oversized and duplicate probe selections.

The bounded probe only encodes explicitly selected files in memory. Alpha-only candidates keep VP8 color and every non-ALPH payload unchanged. Promotion requires identical size in pixels and byte-for-byte equality of the fully decoded **RGBA**, including alpha and RGB values in fully transparent pixels. It uses no visual threshold. Supported candidate containers are simple still WebP; animated and metadata-bearing cases are excluded rather than stripped. No candidate output is written to or substituted for existing app artwork.

The proposed initial alpha-only subset uses fewer than three million pixels and covers 280,473 encoded alpha bytes: landmarks, Beijing street, traveler atlas, market attendant walking atlas, and female front-diagonal atlas. The bounded run used this command after the active browser lane released:

```bash
python scripts/audit-pwa-artwork-compression.py \
  --build e80155285ba778af76f087ba6c93ffbb9ec63198 \
  --strategy alpha \
  --probe diorama/landmarks.webp \
  --probe diorama/beijing-today.webp \
  --probe chibi/travelers-walk-v1.webp \
  --probe chibi/market-attendant-walk-v1.webp \
  --probe chibi/female-front-diagonal-v1.webp
```

The re-encode tool labels verified byte deltas; shipping any artwork change would be a separate review, require at least **20 KiB (20,480 B)** of objective savings and preserve every existing URL and dimension. An in-memory decode match on the local libwebp decoder is not a Safari or device compatibility claim.

## Bounded evidence

The alpha-only run processed **2,963,113 pixels** in **29.356 seconds** of wall time on the local host. Encoder method 6 used the original decoded alpha with synthetic black RGB only to obtain a disposable ALPH payload; synthetic color data was never used in a candidate. All five distinct candidates kept the original dimensions, matched every decoded RGBA byte (including RGB under alpha zero), and kept all non-alpha payloads byte-identical under the local libwebp 1.6.0 check.

| Asset path under `art/` | Dimensions | Original | Candidate | Verified saving |
| --- | --- | ---: | ---: | ---: |
| `diorama/landmarks.webp` | 960×960 | 224,588 B | 220,250 B | 4,338 B |
| `diorama/beijing-today.webp` | 1120×1000 | 208,282 B | 208,282 B | 0 B |
| `chibi/travelers-walk-v1.webp` | 627×627 | 139,668 B | 135,398 B | 4,270 B |
| `chibi/market-attendant-walk-v1.webp` | 768×512 | 60,306 B | 59,448 B | 858 B |
| `chibi/female-front-diagonal-v1.webp` | 384×352 | 76,530 B | 76,530 B | 0 B |
| **Total** | — | **709,374 B** | **699,908 B** | **9,466 B (9.24 KiB)** |

The candidates were temporary in-memory buffers only. A separate post-probe comparison verified all 119 source and packaged artwork hashes still matched the original inventory. The combined verified savings did not meet 20,480 B, so **retain every artwork file unchanged**. No broader re-encode sweep or whole-image lossless variant was run; the sample cannot rule out all other encoders or images. The result does not change PWA network policy and supplies no browser-rendering or performance claim. Raw inventory and probe JSONL SHA-256 prefixes are `e84bb0a5` and `505d923f`.
