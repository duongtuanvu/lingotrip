# Next eligible batches

- HUD is shared by all 14 maps. With UX08-B15, nine maps have layered defaults: airport, Dongzhimen, hotel, restaurant, convenience, Hutong, market, London café and London Tube. Keep their explicit legacy options and existing authored IDs.
- Continue UX08-B19 (tutorial courtyard) and B20 (tutorial station) from their existing independent branches; confirm walkthroughs in both directions before enabling either by default.
- Đông Thành (#143), Bắc Hải (#144) and Palace (#146) are opt-in previews. Release independently after geometry, direct interactions, routes, offline resume and legacy fallback pass. Verify the physical Bắc Hải/Palace route without both preview flags when either default is changed.
- UX09 remains open. Chromium at 375 px is mobile emulation, not Safari or an iPhone. The latest WebKit 2215 binary downloaded on 2026-12-09 but cannot launch on this host because GTK4/WPE libraries are missing. Arrange a supported test environment and do not mark real-device or sustained FPS evidence as passed.
- RPG remains paused at #68. Do not resume until UX acceptance criteria are met. No Life Simulation runtime or production deployment.
