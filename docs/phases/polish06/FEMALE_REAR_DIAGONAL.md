# POLISH06-B05 · Female traveler, away-camera diagonals

The market-only walk lab now uses an original eight-frame rear three-quarter atlas for the female traveler, mirrored for both uphill screen diagonals. The atlas is 384 × 352 alpha WebP (68,878 bytes). A dedicated sector test preserves horizontal and toward-camera selection; an unavailable frame uses the existing walk row. Physics, save format, and the non-preview renderer are unchanged.

Actual browser views: [375px right](evidence/375-rear-diagonal-right-female.jpg) and [desktop left](evidence/desktop-rear-diagonal-left-female.jpg). The browser tests drive the scene using real mouse and emulated touch input, verify multiple frames, and check the persisted destination and return to idle. Side-only foot correction does not activate on the new diagonals.

Local PASS: build, lint, format check, 159 Node tests, and 13 targeted Chromium diagonal and keyboard tests. One mobile hardware-keyboard case is intentionally skipped. Physical device performance, male rear diagonals, and new straight vertical poses are not verified in this batch.
