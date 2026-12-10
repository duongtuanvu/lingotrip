# Cartoon and map actions as the default

Base `51e23b682c027b305adecc9526f9eddf7cd94bea`. A plain URL now selects the already-approved Cartoon art and interactions. This changes default selection, not the underlying art assets, gameplay saves, Worker, D1 or deployment settings. Explicit Classic and map-specific fallbacks remain available; `?map-actions=off` preserves direct purchases and unrestricted boarding while using Cartoon. Old opt-in links remain valid.

## Local verification

- Build (including TypeScript, content manifest and PWA generation), scoped ESLint and Prettier, and 88 scoped Node tests passed.
- Chromium desktop and 375 px touch: clicked the actual restaurant chair on a plain URL, verified sitting, opened the meal menu, stood up and verified Classic remained available.
- Browser scope includes the 16 maps on a plain URL, the complete apple order, cancellation, sample ticket/boarding and its fallback, hotel check-in, bench sit/stand, Classic/direct purchase and an offline checkout through the Service Worker. The initial London seeder incorrectly used Beijing's profile key; corrected the test to use London's stored experience and kept the same scene/art assertions.
- Checked preserved saved position when rendering the Market entrance and northern aisle in both visual modes. Existing save keys and schema are unchanged; local tests use synthetic profiles.
- No physical device or CI pass is claimed. No manual deploy was performed. Confirm the live root URL separately after Cloudflare serves the new entry.
