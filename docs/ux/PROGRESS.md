# UX progress
- Prior UI shell improvement [PR #69](https://github.com/duongtuanvu/lingotrip/pull/69) merged at `39faa14358fe59ecc6304806b8d812f3bd90e25c`, local 125 unit / 92 Chromium browser / 124 Worker browser + D1 passed; not a layered renderer or UX07 completion.
- RPG06-B02 [PR #68](https://github.com/duongtuanvu/lingotrip/pull/68) is the last RPG merge, `f05c749d36f5f5505f68b046bfcf0d605719744a`. Existing B03 branch has no authored implementation to merge at transition. RPG stays paused.
- UX00: source audit and baseline measured; branch `feature/ux00-world-design-audit`. Legacy gameplay remains active.
- UX01–UX09 are not complete; see [next action](NEXT_ACTION.md).

- UX00 audit [PR #70](https://github.com/duongtuanvu/lingotrip/pull/70) merged at `4aa9d091c2380ef56b597dc947fc10044ec0228e`. The baseline and concept plan are checked in.
- UX01-B01: playable opt-in layered Phaser market preview; 2-axis camera and independent world props in the existing map. Not UX05 acceptance. See [evidence and limitations](../phases/ux01/PROGRESS.md).
- UX01-B01 [PR #71](https://github.com/duongtuanvu/lingotrip/pull/71) merged at `0212c6e5c4a28acf019f6eab978e155eeaffad63`; 127 unit / 94 browser / 124 Worker browser and D1 pass.
- UX01-B02: foreground occlusion and depth-aware body picking; actual behind/in-front evidence on both viewports. Full local regression ahead of merge.
- UX01-B02 [PR #72](https://github.com/duongtuanvu/lingotrip/pull/72) merged at `c0ce8a7024446a4ab1f79f449dc6f4c6b952e60f`, 128 unit / 96 browser / 124 Worker browser and D1 pass. Layered-renderer pilot has actual foreground occlusion evidence; market full acceptance remains blocked on geometry/assets.
- UX02-B01: authored walkable boundary, 12 real footprints, deterministic interaction anchors and safe legacy-position recovery in the opt-in market. Static paths for all 135 existing order variants validated against this geometry. Full local browser regression before merge.
- UX02-B01 [PR #73](https://github.com/duongtuanvu/lingotrip/pull/73) merged at `cf89d48753c8a081c4a23aecc132b9cd610ad37a`: 131 unit / 98 browser / 124 Worker browser and local D1 passed.
- UX03-B01: market preview uses an asset registry and distinct authored props. The visible prop takes priority over a nearby NPC's extended touch halo; an explicit NPC badge tap still works. See [results and evidence](../phases/ux03/PROGRESS.md).
- UX03-B01 [PR #74](https://github.com/duongtuanvu/lingotrip/pull/74) merged at `732aef5c4d663d4677486adc1518d707d1c183de`: 133 unit / 100 browser / 124 Worker browser and local D1 passed.
- UX04-B01: improve two-axis camera follow, resize and reduced-motion behavior in the layered market preview; see [batch notes](../phases/ux04/PROGRESS.md). Character animation remains a separate batch.
- UX04-B01 [PR #75](https://github.com/duongtuanvu/lingotrip/pull/75) merged at `0a68008b8d72b962d32667b5ee51481198771e07`: 134 unit / 102 browser / 124 Worker browser and D1 local passed.
- UX04-B02: add distance-driven chibi walk sprites and static reduced-motion poses to the opt-in layered market. See [batch notes](../phases/ux04/WALK_ANIMATION.md).
- UX04-B02 [PR #76](https://github.com/duongtuanvu/lingotrip/pull/76) merged at `5213338fdac10fad2a48f1661599b16c7cc60981`: 136 unit / 106 browser / 124 Worker browser and local D1 plus an offline movement check passed.
- UX04-B03: render Lâm An's walk cycle in the layered market without changing the existing NPC routine. See [batch notes](../phases/ux04/NPC_MOTION.md).
