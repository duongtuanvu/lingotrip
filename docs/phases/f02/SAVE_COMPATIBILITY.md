# F02 save compatibility

Audited against merged F01 `51e23b6`. The F01 character store stays byte-for-byte unchanged. It retains version 1, the separate China/UK Web Lock names, optimistic revision checks and no writes on corrupt/unsupported storage.

- Character data accepts optional, catalog-validated hair and outfit fields. Existing F01 records have no such fields and continue to load without migration writes. The display may choose the catalog defaults, but only an explicit character save updates that country's version-1 record and revision.
- Life movement uses a separate version-1 key per destination. A fresh choice still comes from the existing start-scenario resolver; a valid walk save only resumes an owned map in China or the UK. An invalid/future/cross-country or unreadable key is read-only, including an existing zero-length value. A missing key is new, not corrupt.
- Position checks reuse normal renderer-aware restoration and support the opt-in expanded market geometry independently of its Travel cache. Other Travel profiles and save keys are never written by this store. No inventory, career, clock, world simulation or economy is added.
- A browser restart after successful movement can read the same Life coordinates. This audit covers in-memory serialization, read-only fallback and a deterministic mock of the existing per-country lock/revision race. It does not claim newly verified browser-native locks, physical devices or Cloudflare/D1 behavior.

Scoped verification: 12 Node cases passed for unchanged F01 stores, optional wardrobe validation, existing byte-level key isolation, stale-tab writes, both country resumes, expanded Market, denial/quota and corrupt position data. Scoped ESLint passed.
