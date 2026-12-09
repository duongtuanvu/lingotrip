# UX09-B14 · Scene-retention attribution

## What prompted this check

UX09-B11 observed a **candidate** post-GC heap increase over 22 measured market → Hutong → market round trips after three warmups: early-versus-late medians rose by about 0.49 MB on both desktop and 375 px profiles. Its attached canvas count (one), CDP node/document counts and live DOM element counts were stable. That run is useful evidence, but without an idle or UI-only control it does not distinguish renderer retention, bounded gameplay history, JavaScript engine warmup, or ordinary sampling variation. A slope is not by itself a memory leak.

## Source audit

| Lifetime | Actual owner and cleanup in the audited source | What would implicate it |
| --- | --- | --- |
| Phaser scene between portals | `createGame` constructs one Phaser game and one `Trip` scene. The portal changes the world and calls `this.scene.restart()` (`apps/web/src/scene.ts`). The scene clears badge anchors on create; on shutdown it disconnects `ResizeObserver`, removes the scale callback and browser visibility/pagehide listeners, destroys and clears dynamic views, clears targeting arrays, unsubscribes the market observer and drops market controllers. In the installed Phaser source, InputPlugin/KeyboardPlugin shutdown remove their listeners, and `DisplayList#shutdown` destroys display entries. | Growing browser listener counts uniquely under travel would motivate looking for a global subscription; stable DOM counts alone cannot rule out a JS-only Phaser emitter/closure. An accumulating retained path to old display entries or old scene hit-target collections would be actionable. |
| Canvas/texture artwork | `Trip.preload` skips known texture keys. `art-direction.ts`, `projected-furniture.ts`, and `market-actor-contact.ts` reuse asset/variant keys; actor-frame support is a `WeakMap`. The generated fixed-key contact texture in `market-ground-contact.ts` removes its key on scene shutdown. Phaser text and Canvas texture source cleanup return canvases to its pool; this can keep a high-water allocation without retaining a growing set of scene owners. | Fixed-key texture counts and sampled allocation growth should settle once both maps have loaded. A retained texture key or detached canvas count that increases on repeated visits to the same two maps would need targeted ownership inspection. The diagnostic does not read global texture/pool counters. |
| Gameplay events and local state | `createJourneySignals` shares one bus across portals, with default history capacity 96 and matching eviction of deduplication IDs in `packages/core/game-events.ts`; `dispose()` empties observers and state. Enter/exit publications legitimately fill the bounded history during the first visits. `main.tsx` replaces the profile and deduplicates `visited`/interaction IDs, debounces future profile writes, and disposes the journey, game, timeout and global hooks on unmount. `save.ts` caches derived navigation with weak keys and saves per experience. | A rising `data-game-sequence` confirms activity, not retained history. Exclude a 24-trip warmup so the 96-entry history has room to reach capacity before comparing slopes, then inspect a true retaining path if growth remains. |
| Released content | `apps/web/src/released-language.ts` uses an abortable fetch and removes online/offline/visibility listeners when its effect changes; it holds a current keyed result, not an unbounded per-visit collection. A local profiling run using only navigation does not test repeated live dialogue/audio/catalog traffic. | A separate Worker-backed dialogue/audio soak is needed before attributing or clearing memory in those systems. |

## Diagnostic and how to reproduce

`scripts/attribute-scene-retention.mjs` starts one Chromium, then uses fresh local-only guest contexts and three mutually exclusive modes: **idle**, **panel** (open and dismiss Nearby twice), and **travel** (the same two nearby panels with a real portal action into Hutong and back). It waits for the expected layered Phaser canvas after every portal and for the panel to close. All modes use one calibrated per-profile dwell floor, a minimum settle time after the action, and the same checkpoint cadence and post-GC commands. It samples V8 heap bytes and CDP node/document/JavaScript event listener counters and reports outstanding sampled allocation sites from same-origin scripts. Fixed URL/source checks avoid accidentally testing production or disclosing profile fields.

Build/serve local with the normal app workflow, then run:

```bash
LT_TOUR_ORIGIN=http://127.0.0.1:4173 \
LT_BUILD_REF=<tested-commit> CHROMIUM_BIN=<chrome-executable> \
LT_RETENTION_DEVICES=desktop LT_RETENTION_WARMUP=24 \
LT_RETENTION_CYCLES=12 LT_RETENTION_STRIDE=3 \
node scripts/attribute-scene-retention.mjs > scene-retention.jsonl
```

`--plan-only` validates/configures the run without launching Chromium. The script excludes warmup samples and records a post-warmup cycle-zero checkpoint separately in every mode. On the selected configuration this yields five measurements per mode (0, 3, 6, 9, 12); early/late medians use two checkpoint values each. Keep a separate profile/guest for each mode. An allocation stack tells where sampled live bytes were allocated, not why they are retained; never treat it as a retaining path. No gameplay hooks, schema changes or asset eviction were added.

## Initial controlled run

Actual run: Chromium **140.0.7339.186**, Node **24.22.3**, desktop viewport **1280×900**, one browser, independent guest contexts, offline service worker registration blocked, reduced motion, exact B11 build `101d88018b0aacfbe83b27bc18cb7267eb834a6d`. The #165 source audit informed the instrumentation; the measurement deliberately used the B11 build for comparison. Three measured calibration round trips were 2,179 / 1,021 / 917 ms; all controls used a 2,500 ms dwell floor and 500 ms post-action settlement. Each mode completed 24 unmeasured warmups and five checkpoints over 12 measured cycles. The travel sequence was already 97 at cycle zero and ended at 145, consistent with +4 signals per measured round trip and with the history cap already being exercised. No uncaught page errors.

| Mode | Early-to-late median heap delta | Fitted bytes/cycle (all five checkpoints) | Heap change from cycle 3 to 12 | Documents and attached canvas |
| --- | ---: | ---: | ---: | --- |
| Idle | +235,252 B | +32,829 | +50,972 B | 42, one canvas |
| Nearby panel only | +220,706 B | +28,899 | +36,336 B | 42, one canvas |
| Real travel | +535,520 B | +69,160 | +436,204 B | 43, one canvas |

All three controls stepped by exactly +7 CDP nodes and +13 browser listeners between the first and second samples, then stayed flat. The idle sequence stayed at 1, so startup/control effects can explain some increase even without UI interactions or map transitions. Travel exceeded the panel control by 314,814 B using the median-window metric and 399,868 B from cycle 3 to 12. This is a **travel-specific retention candidate**, not proof that old scenes accumulate forever or that the increase comes from a particular class. There were no observed repeated canvas or DOM/listener-count increases after the first sampling interval. The 375 px B11 result was not repeated under the controls.

Sampled travel allocations include a minified `create > create > … > lineStyle` stack (~31 KB), a texture/data initialization stack (~29 KB) and an `addKeys > addKey` stack (~8 KB), which are useful starting points for snapshot dominators. Those sizes are statistical samples from allocation sites, not total heap ownership. Phaser's installed `Graphics#preDestroy` clears `commandBuffer` and `KeyboardPlugin#shutdown` destroys registered keys; sampling their allocation sites does not override this static evidence or identify a surviving instance. The differential was measured in one short, ordered desktop run and its slope is sensitive to the early shared step and the last travel sample. Do not make an app change from this evidence alone.

## Follow-up threshold

Repeat with independent browser sessions, reverse mode order, add 375 px and a supported physical device, and measure at least 60 post-warmup cycles before claiming a persistent trend. If the travel-minus-panel differential repeatedly rises after warmup, take early/late heap snapshots in a **separate** matching run; inspect dominators/retaining paths for old scene-target arrays, views, event listeners, profile state and generated textures. To test a bounded-cache explanation directly, compare two warmed maps with repeated traversal of several already-visited maps before introducing first-time maps. Keep trace/snapshot files local; publish aggregates only.

The browser JS heap profiler does not measure renderer/GPU allocation, Chromium process RSS, full decoded image memory or actual phone memory pressure. Neither this diagnostic nor B11 certifies sustained FPS, no memory leak, production readiness or physical-device support.
