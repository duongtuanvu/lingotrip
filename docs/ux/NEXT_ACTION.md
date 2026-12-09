# Next eligible batches

- All 14 existing maps now use their layered world layouts by default; the shared HUD remains, and renderer-specific legacy parameters and authored IDs remain supported. Players starting a fresh Beijing journey still enter at the airport.
- UX09 is not complete. Market benchmark and keyboard/dialogue focus checks are recorded in [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) and [GAMEPLAY_ACCESSIBILITY.md](../phases/ux09/GAMEPLAY_ACCESSIBILITY.md). Continue a consolidated regression on default worlds, review initial JS payload and cold loading, and measure longer sessions/device FPS before calling production quality complete.
- Desktop Chromium and 320/375px emulated touch are not Safari, WebKit or an iPhone. Playwright WebKit 2215 cannot launch on the current host because GTK4/WPE libraries are missing; repeat on a supported host and run actual-device checks. Do not count either as verified until they run.
- Keep RPG paused at #68 until UX acceptance criteria are met. No Life Simulation runtime or production deployment.
