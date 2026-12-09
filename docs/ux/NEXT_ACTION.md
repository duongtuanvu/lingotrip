# Next eligible batches

- HUD is shared by all 14 maps. Thirteen now have layered defaults: airport, Dongzhimen, hotel, restaurant, convenience, Hutong, market, London café, London Tube, Đông Thành, Bắc Hải, Palace and the tutorial courtyard. Keep their explicit legacy options and existing authored IDs.
- Complete the tutorial station default rollout (UX08-B25) while keeping both courtyard renderers interoperable. A fresh guest still starts at the Beijing airport.
- UX09 baseline [measured the market on Chromium](PERFORMANCE_REPORT.md). Continue focused accessibility, mobile device verification and sustained memory/performance checks. Playwright 375px is emulation, not Safari or an iPhone. Downloaded Playwright WebKit 2215 cannot launch on the current host due to missing GTK4/WPE libraries; do not count it as verified.
- RPG remains paused at #68. Do not resume until UX acceptance criteria are met. No Life Simulation runtime or production deployment.
