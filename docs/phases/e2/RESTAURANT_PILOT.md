# E2-01 · Vật liệu B cho nhà hàng Bắc Kinh

## Scope
Gate 1: Dương Tuấn Vũ approved style B for one opt-in E2 scene. Adds B finishes to Beijing restaurant only, preserving normal render, geometry, hit points, content, quests and saves. No changes to Worker, D1, PWA code or deployment. This is the material foundation, **not** a Gate 2 candidate.

## Verified locally
Build/typecheck and scoped ESLint/Prettier passed. 6 Node cases. 12 Chromium cases, desktop and touch 375px: original/B, wrong-meal quest and inventory reward, doors and circulation, reload, offline and legacy fallback. Local Worker was not running, so published on-device language fallback exercised. Actual iPhone unverified.

- Local comparison flag: `?visual-pilot=restaurant-b`; no flag preserves current artwork. Conflicting `restaurant=legacy` keeps the legacy renderer.
- Browser first launch of newly parameterized specs reported a duplicate title. Corrected the test titles (not expectations) before the complete 12-case pass.
- Next: use physically matched furniture sprite renders, then package an owner-only real gameplay comparison with assets and performance evidence. Gate 2 remains pending.

## E2-02 · Nội thất đúng góc chiếu

Re-renders 3 original Blender models (stone table, padded oak chair, service counter) for the actual playable room projection rather than stretching the separate Lab sprites. Physical anchor, depth, footprint and stable IDs remain attached to real objects; existing projected props are the missing-texture fallback. Only B in the Beijing restaurant loads these sprites in Phaser. Assets add ~27 KiB to the built art and are included in the existing precache without changing service-worker code. No production deployment.

Build/typecheck, scoped ESLint, 6 Node, 6 targeted Chromium game regressions with Style B on desktop and touch 375px, including direct pickup counter interaction, doors and circulation, profile reload, offline and fallback. Real screenshots inspected. Local published-language fallback, not a Worker integration result. Not a physical device test.

Build provenance: original project Blender scripts and world geometry; camera elevation `asin(22 / 31)` ≈ 45.21°, 45° azimuth. Anchors refer to z=0, not the bottom of the image. To reproduce, run `blender -b -t 2 --python <path>/restaurant-kit/render-for-layered.py -- --base <path>/render-trial.py` from a writable art workspace. Encode WebP 89, keeping square frame and alpha. Do not stretch preview 30° sprites into the existing floor.
