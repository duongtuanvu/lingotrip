# E2-01 · Vật liệu B cho nhà hàng Bắc Kinh

## Scope
Gate 1: Dương Tuấn Vũ approved style B for one opt-in E2 scene. Adds B finishes to Beijing restaurant only, preserving normal render, geometry, hit points, content, quests and saves. No changes to Worker, D1, PWA code or deployment. This is the material foundation, **not** a Gate 2 candidate.

## Verified locally
Build/typecheck and scoped ESLint/Prettier passed. 6 Node cases. 12 Chromium cases, desktop and touch 375px: original/B, wrong-meal quest and inventory reward, doors and circulation, reload, offline and legacy fallback. Local Worker was not running, so published on-device language fallback exercised. Actual iPhone unverified.

- Local comparison flag: `?visual-pilot=restaurant-b`; no flag preserves current artwork. Conflicting `restaurant=legacy` keeps the legacy renderer.
- Browser first launch of newly parameterized specs reported a duplicate title. Corrected the test titles (not expectations) before the complete 12-case pass.
- Next: use physically matched furniture sprite renders, then package an owner-only real gameplay comparison with assets and performance evidence. Gate 2 remains pending.
