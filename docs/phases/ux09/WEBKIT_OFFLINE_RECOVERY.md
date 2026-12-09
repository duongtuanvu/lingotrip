# UX09-B40 · WebKit service-worker recovery with a disconnected origin

This follows [the iOS Safari service-worker hotfix](https://github.com/duongtuanvu/lingotrip/pull/189)
without changing the shipped worker or its cache version.

- Chromium retains Playwright network-offline emulation and asserts the offline
  flag, service-worker response, active controller and playable scene.
- Linux WebKit uses actual transport failure. It stops the test HTTP server,
  independently checks that the origin is unreachable, and reloads the same
  controlled page. The browser must still render the game. No request routing
  or mocked response supplies the shell.
- Both paths check a clean install beside an `/index.html` redirect and a
  previously affected client migrating without clearing data. Existing checks
  for the redirected candidate rejection, unrelated caches and restored
  progress remain.
- Playwright WebKit 26.0 (2215, Linux WPE) launches on the local host after
  provisioning the official browser and missing system libraries. The
  original browser-emulated offline reload returned an internal WebKit error.
  These modes measure different conditions: a working cached reload when
  the origin is gone does not establish Safari or iPhone Airplane Mode behavior.

Physical iPhone Safari, Home Screen PWA and Android remain unverified.

**Local verification:** 4/4 PASS: two Chromium offline-emulation cases
and two real WebKit origin-down cases on the built candidate. This is
targeted service-worker coverage, not a full browser regression. Airport
pointer and portal verification is tracked separately.
