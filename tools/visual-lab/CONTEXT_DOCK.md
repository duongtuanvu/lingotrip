# D06 interaction-dock prototype

The Lab dock opens only after the existing navigation system reaches the
approach point for the Apartment sofa or Café order counter. It does not replace
the in-world object, scene routing, or keyboard discovery controls. Closing the
dock returns focus to the original action button or world. Room changes and new
pointer routes dismiss it. Nonmatching objects retain normal feedback.

The sample offers a choice, explicit feedback, Hanzi/pinyin/Vietnamese vocabulary
and a reversible in-memory save. Reload clears the save; there is no connection
to accounts, profiles, SRS, IndexedDB, PWA, or other gameplay systems. The sofa
does not have an audio control because no matching recording was verified.
The café control plays a local on-demand recording of the single word 茶
(chá), not a recording of the complete order.

Audio credit: 茶 (chá), The Shtooka Project, Wei Gao and Vion Nicolas (2006),
[original recording](https://commons.wikimedia.org/wiki/File:Zh-ch%C3%A1.ogg),
[CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/).
This is the repository's MP3 mono derivative (no wording or tempo change), copied
unmodified. SHA-256:
`fc277222fb3cfd2f7018df3fd4d7724eb5035eda9a52fc28ce8decad42370d29`.
Evidence: `content/language/sources/shtooka-audio-pilot.json`,
`apps/web/public/audio/credits.html`, and the source MP3 at
`apps/web/public/audio/zh-cn/tea.mp3`. Preserve attribution with any distributable
build of this prototype.

## Integration

New files: interaction-dock.ts, interaction-dock.css, context-audio/tea.mp3,
interaction-dock.spec.ts, and CONTEXT_DOCK.md. The adapter in main.ts imports the
module, mounts it on the Lab world, dismisses it on scene changes and new routes,
and opens it at the existing arrival callback after the portal branch returns.
The local playwright.context.config.ts and vite.context.config.ts isolate testing
on port 4306; they are not necessary for downstream integration.

Historical object-only stage: the staging baseline had decorative actors
without routable NPC interaction targets. Assistive-technology
hardware, physical mobile devices and hosted preview remain unverified. This
does not alter the production game, change any approval status, or complete E1.

## Workplace attendant: actual NPC proof

The Premium pack has a separate standing attendant beside the parcel-work area.
His static marker participates in normal collision and is identified as kind
`npc`. A click or touch on his rendered body routes the player to a legal
approach point. The object action list also supports keyboard access. The NPC is
unavailable if the selected pack has no matched raster. The desk action remains
an independent, player-only animation on a separate target and path.

The preview scene reuses the repository's `journey-come-in`,
`journey-thank-you` and `journey-you-are-welcome` in
`content/learning/journey-phrases.json`. The office scenario and question are
new preview copy; there is no grading of free-form speech or pronunciation.
The available local audio is only the reply 谢谢 (xièxie), not the invitation.
Source: [谢谢 recording](https://commons.wikimedia.org/wiki/File:Zh-xi%C3%A8xie.ogg),
The Shtooka Project, Wei Gao and Vion Nicolas (2006),
[CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/).
This is the unchanged project MP3 derivative; the repository's conversion from
Ogg changes the format, not the phrasing or speed. SHA-256:
`4eb8509aa146c4148e2a56249369771be06ee1098e045a0541cfd7aa07bb1fb4`.

This creates no dynamic NPC scheduling, branching quest, learning progress or
production release approval. Physical phones and Safari were not tested.
