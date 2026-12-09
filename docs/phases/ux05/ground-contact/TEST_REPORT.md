# Market art pilot — prop contacts

This pass addresses the apparent gap from a single fuzzy shadow placed under a prop's logical origin. Twelve art profiles now align a visual pivot and up to four painted contact points with the cutout's real supports. Paint a small, darker contact at each foot and a low-opacity footprint behind it. The strongest visual changes are at the fruit stall, table, signpost, baskets and scale. Preserve each prop's original map coordinate, depth, navigation footprint and entity ID. Actual sprite pixel hit testing follows the visual, rather than any new collision shape.

The patches are built together in one scene-owned Canvas texture, above the paving and below the props and actors. Only the matching art receives new contacts. Generic fallback art retains the original oval shadows, including on the legacy/default map. No new dependencies, network assets, shaders or runtime AI.

- New: `/?layered=market&marketLayout=polish&marketLight=aisle`
- Prior lighting preview: add `&marketGround=previous` to the same URL.
- Both use the same baked aisle light. The comparison isolates the prop contacts.

## Verification

Capture the same game camera and spawn in both modes at 1280 × 720 and emulated 375 × 812. Compare the feet and bases without retouching game images. Local Chromium scenarios cover desktop click, mobile touch, preserved player shadow tracking and the lost-bag pickup, reload and one reward in the preview. Verify default/legacy stays opt-out. The unit tests verify that a profile can only bind to its own texture, and that the visual contacts scale from the same pivot as the art.

Asset check: inspected the original alpha masks and sampled the final 34 raster contact marks; all are on opaque art (alpha ≥ 220). The signpost contact is authored against the SVG's bottom edge. Tests and screenshots are from the local build, not a deployment or a real phone.

## Local timing

The baseline includes the prior lighting pilot. Chromium headless on the same sandbox, Phaser Canvas, DPR 1, stationary camera and reduced motion. Three interleaved 2.2 s samples per mode; median of per-run FPS and per-run p95 interval.

| Viewport | Baseline → contacts FPS | Baseline → contacts p95 |
| --- | ---: | ---: |
| Desktop 1280px | 57.75 → 56.39 | 16.8 → 16.8 ms |
| Mobile emulated 375px | 60.00 → 58.64 | 16.8 → 16.8 ms |

Samples are short and do not demonstrate real-device or walking performance. [Desktop](desktop-frames.json) and [mobile](mobile-frames.json) sample results.
