# POLISH03-B04 · Seasonal produce, weighing and packing

The fruit basket visually depicts the three existing seasonal vocabulary items (pear, mango, strawberry). The scale and packing desk use recognizably different silhouettes and remain aligned with their established trigger/hand-off IDs. Both make clear in-world locations for the existing slip and order flows. Original real-alpha WebP pieces are bundled statically; the old market and earlier preview still use existing assets.

Actual 375px captures: [seasonal shelf](evidence/375-seasonal-fruit.jpg), [scale](evidence/375-market-scale.jpg), [packing](evidence/375-packing-station.jpg). Tested via Chromium emulation, not iPhone hardware. The market is not visually complete; legacy canopy, storage/tasting, boundaries and natural walking need more work.

PASS: build, lint, format, 150 Node tests (including all 135 order routes), and 22 Playwright Chromium desktop/375 cases including direct asset taps, restore and actual bag/slip handoff.
