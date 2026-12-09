# UX09-B16: Offline package asset coverage

Source baseline: main #167, `2f27168c4940e45ba4fcf0236e4cf0f1a613412e`. This check adds no runtime or offline policy change.

From the repository root:

```sh
npm run build
node scripts/check-offline-assets.ts
```

The optional first script argument points to another **locally generated** build directory for debugging, e.g. a temporary copy; do not use an untrusted service-worker file. The script reads the worker's real precache array and checks exact filename case, that listed files exist, and that copied public files are byte-for-byte identical to source. It checks the actual renderer flags and legacy backdrops for all 14 authored worlds, generic fallback art and the shared character/diorama atlases, plus the layered market, restaurant, hotel and convenience texture registries. It detects missing registry URLs independently of the build inventory, which alone could overlook an asset missing from both the public directory and the build.

All public assets remain precached except the four on-demand ambience tracks. Node verifies the generated worker's fetch admission leaves both ordinary and navigation-mode `/api/` GET requests alone and bypasses normal ambience asset requests. No browser fetch, cache installation, offline gameplay, device compatibility, or network performance claim follows from this test. Existing browser suites remain the source for PWA update and offline journey evidence.

## Evidence

- PASS: matrix against a fresh local Vite build and its generated offline worker: 14 default/legacy pairs, 38 shared texture URLs, 64 specialist texture URLs, 152 byte-identical public files, 152 precache entries, four excluded ambience tracks and API fetch bypass.
- PASS: test rejected three deliberate changes in independent temporary build copies: `object.svg` was renamed to `Object.svg`; bytes differed from source; or the precache entry was removed. The built package and source assets were not changed for these controls.
- PASS: scoped ESLint and formatting.
- PASS: fresh build (TypeScript, language manifest 0.2.11 with 1,101 published revisions, Vite, worker generation). Vite reported the existing >500 kB minified chunk warning. No browser or device was used.

