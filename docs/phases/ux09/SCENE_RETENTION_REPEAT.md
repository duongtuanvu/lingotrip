# UX09-B20 · Independent retention repeat in reverse order

## Status and provenance

**Desktop protocol complete (PASS). Retaining path not verified.** All three 60-cycle desktop arms completed in reverse order. The 375 px control repeat and all physical-device work are still unverified.

Branch baseline: `4a48115c9f7babd7a127405020c7dcf67a2cc62c` (#172). For a meaningful repeat, serve the **same immutable built assets** as B11/B14, effective app source `101d88018b0aacfbe83b27bc18cb7267eb834a6d` and content digest `5e2c6dc3aa59123cab271d9e43146ebb9a11157d1b43eb24ddd39681587fd80b` across the entire experiment. Do not rebuild or apply the newer atlas to this comparative bundle. Measuring the earlier build does not certify current main or the deployed site. Reuse unchanged `scripts/attribute-scene-retention.mjs` SHA-256 `619ed9f4f795c344590ba457c53de90b9931b7d40de24b91eed10015d51e7c46`. It already accepts a deliberate order via `LT_RETENTION_MODES`; no runtime instrumentation or application change is needed.

Exact browser for the repeat: Chromium Headless Shell **140.0.7339.186**, same as B14. One independent browser invocation; calibration and each control open separate, freshly seeded guest contexts. Desktop starts at 1280×900, DPR 1, reduced motion and service worker registration blocked, matching the comparison. The route is the layered Beijing market → Hutong → market; no Worker-backed learning, real user data, GPU/RSS measurement or production traffic.

## Experimental protocol

1. Verify the build digest and browser version. Serve the artifact on loopback and confirm the served index matches the copied artifact.
2. Calibrate the same wall-time dwell floor for all modes on this device. Use **travel → panel → idle**, the reverse of B14. The three actions are two actual map transitions through the authored portals selected in Nearby, two Nearby-panel open/close cycles without leaving the market, or no user action.
3. Do not sample the first **24 cycles per mode**. Collect cycle zero immediately afterwards, then **60 complete measured cycles per mode**, post-GC at 0, 5, 10, …, 60 (13 checkpoints). Keep 500 ms minimum settlement after each action and the identical configured dwell floor; actual slow round trips may exceed the floor.
4. Record sample numbers, heap bytes, CDP nodes/documents/JS event-listener counts, live canvas count, current-world/game-sequence marker, and same-origin outstanding allocation-site samples. Preserve JSONL, runner stderr and run timestamps. Expect three complete summary records, no page errors, and one attached game canvas. Require exact checkpoint cycle sequence in all modes. Travel should advance the game sequence by four per completed round trip; controls should not advance it.
5. Compare early versus late medians, all-checkpoint fitted slope and a sensitivity view excluding cycle zero. Compare travel against **both** controls. Check whether the travel-minus-panel change remains positive through middle and late windows rather than appearing only in the first or final sample. Compare windows independently without labeling a nearest single observation as a plateau.

At B14's 2.5 s calibrated dwell, 84 cycles × 3 modes implies ~10½ minutes plus browser/GC/driver overhead for desktop. Reserve roughly 12–15 minutes for the initial lane, and a similar separate slot for 375 px only if available. Do not substitute a short or incomplete run for the stated 60-cycle completion.

Illustrative command after serving the verified artifact at an isolated local port:

```bash
LT_TOUR_ORIGIN=http://127.0.0.1:4262 \
LT_BUILD_REF=101d88018b0aacfbe83b27bc18cb7267eb834a6d \
CHROMIUM_BIN=/path/to/tested/headless_shell \
LT_RETENTION_DEVICES=desktop LT_RETENTION_MODES=travel,panel,idle \
LT_RETENTION_WARMUP=24 LT_RETENTION_CYCLES=60 \
LT_RETENTION_STRIDE=5 LT_RETENTION_SETTLE_MS=500 \
node scripts/attribute-scene-retention.mjs > retention-repeat-desktop.jsonl
```

Static verification: ordered `--plan-only` parse and five invalid-input checks passed (duplicate mode, unsupported device, out-of-range cycles, stride over the horizon, and nonlocal HTTPS origin).

## Observed desktop results

The local run completed on 2026-12-09 from **13:52:10 to 14:03:46 UTC** (11 min 36 s). Calibration round trips were 2,306 / 1,316 / 1,282 ms, selecting a 2,700 ms dwell floor shared by each mode. The exact effective bundle and Chromium version above were verified before serving. Node **24.22.3**. There were **39/39 recorded checkpoints**, no uncaught page errors, no runner stderr, and just one attached game canvas at every checkpoint. The travel marker went from 97 to 337: +4 signals per round trip, or **120 real map transitions** over 60 measured trips. The two controls stayed at signal 1. Node and JS event-listener counts increased by seven and 13, respectively, between cycles 0 and 5 in every mode, then both stayed flat; document counts stayed flat throughout each mode.

| Mode | Median heap at cycles 5/10/15 | Median at 25/30/35 | Median at 50/55/60 | Late − early (excluding cycle 0) | Script median delta (includes cycle 0 in early window) | Robust inner slope, cycles 5–55 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Travel | 10,833,008 B | 10,910,716 B | 11,104,660 B | +271,652 B | +763,016 B | +6,791 B/cycle |
| Nearby panel only | 9,430,048 B | 9,587,508 B | 9,604,844 B | +174,796 B | +184,288 B | +4,149 B/cycle |
| Idle | 8,836,580 B | 8,794,032 B | 8,873,804 B | +37,224 B | +46,060 B | +778 B/cycle |

The travel-minus-panel end-to-end change is **+96,856 B** excluding cycle zero and **+578,728 B** in the script’s cycle-zero-inclusive median. That difference between methods is why the first checkpoint is retained, but not treated as evidence of sustained growth. On the post-cycle-zero windows the travel-minus-panel differential was **−79,752 B** from early to middle and **+176,608 B** from middle to late. Travel-minus-idle was **+234,428 B** end-to-end, positive in both adjacent windows. The robust inner slopes are medians of all pairwise slopes on cycles 5–55, not estimates of statistical confidence. Counts at cycles 5–60 were 1,054 nodes / 43 documents / 449 listeners for travel, 966 / 42 / 443 for panel and 958 / 42 / 443 for idle.

This independent repeat still gives a **travel-specific retention candidate**. Its magnitude depends strongly on the measurement window, and it did not separate consistently from the panel control across both post-startup intervals. It does not establish either an unbounded leak or absence of a leak. Continue to a controlled 375 px repeat if available. If it shows a sustained excess over both controls, capture matching early/late snapshots to identify the objects and their real retaining paths rather than modifying scene cleanup speculatively. The existing measurements justify no production runtime change by themselves.

## Interpretation and follow-up

Pass/fail here refers to **protocol integrity**, not a byte threshold or a declaration of no leak. A sustained positive travel differential across an independent reverse-order run would strengthen the candidate, but neither size nor slope alone proves an unbounded leak. Sampled allocation sites are not retaining paths. If the differential is persistent, the next actionable check is a **separate**, controlled early/late heap-snapshot run with actual retaining paths/dominators and equal owner counters. Compare old scene objects versus current owner, reused texture keys, bounded event history and graphics/keyboard objects; do not refactor from an allocation stack. Keep the cycle-zero-inclusive metrics and post-cycle-zero sensitivity separate. The extended run changes the horizon and median windows, so its byte deltas are not a like-for-like percentage improvement or deterioration from B14. Physical Chrome/Safari, performance on devices, and sustained process/GPU memory remain open under either outcome.
