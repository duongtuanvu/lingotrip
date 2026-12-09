# Modern Soft Chibi · A/B/C comparison brief

**D01 design input.** Compare the same place, objects, adult cast and motion.
These are testable briefs, not rendered concepts or approval candidates by
themselves. Shared art and production rules: [Art Bible](ART_BIBLE.md).

## Fixed subject: one city block, one apartment, three adults

1. **Street:** a contemporary Beijing mixed-use apartment building with a
   glass lobby and lift visible through it, a corner café window, entry canopy,
   boundary planting, one bench, bike rack, street lamp, protected sidewalk and
   marked crossing. Rooftops and skyline are separate from playable walkspace.
2. **Interior:** the same resident’s apartment: two-seat sofa against the back
   wall, low table, window, side lamp, shoe cabinet by the entrance, kitchen
   counter and a visible bedroom door. Keep a direct door-to-window route.
   Conceal the nearest tall wall with the same cutaway in all versions.
3. **Cast:** the same adult man with short layered hair and light jacket, adult
   woman with tied-back bob and office-casual clothes, third adult building
   attendant in a practical uniform. Keep all poses, proportions, garment cuts
   and hair shapes constant for the benchmark; styling changes via materials,
   color and lighting only.
4. **Route:** enter via sidewalk, walk past the lamp and behind a tree, tap the
   attendant, approach the glass lobby door, enter the apartment, then walk past
   the sofa. Use identical character height, camera angle, collision, ground
   pivots, framing and follow path. Side-by-side sample frames: exterior at
   entry, tree occlusion, apartment at sofa, adult cast detail. Hold weather,
   exposure settings, day/night switch points and interaction copy constant.
   Use one neutral HUD, same desktop/375px camera rules and same loading test.

## What varies

| Direction | Ground / building / clothing accent / shadow | Material and finish | Strength to validate | Risk to watch |
| --- | --- | --- | --- | --- |
| A · Soft Cozy Modern | Warm ivory `#E8DFD0`, cream stone `#D4C4AB`, sage `#749786`, warm gray `#625951` | Matte plaster, woven fabrics, broad ambient gradients, subtle weathering; warm diffuse light and muted night practicals. | Fast visual recognition, inviting warmth and calm route reading. | A wall and sofa with similar warm values may merge at phone scale; avoid making a modern block look like a period set. |
| B · Premium Modern Chibi | Light mineral gray `#D9DDE0`, slate `#65717E`, muted cobalt `#4B6CA3`, blue-charcoal `#414D5B` | Satin textiles, tinted low-glare glass, precise plaster/metal transitions, tailored fabric folds, graded soft highlights and deeper but short contact shadows. | Contemporary identity and believable depth without needing actual 3D gameplay. | Dark glass, expensive specular layers and extra raster weight can obscure doors or make midrange phones hitch. |
| C · Stylized Urban Life | Street concrete `#CDD5D7`, paper white `#EBECE3`, restrained coral `#C76B5D`, cool ink `#42535B` | More surface detail inside the same silhouettes: tactile pavers, painted curb, window reflections, textile accents and crisp but not hard-edged soft light. | Distinct city texture with believable everyday life and strong adult silhouettes. | Signs, seams and texture could drown out learning objects or look noisy at 375px. Review with labels hidden first. |

**First candidate to prototype:** B. Its glass, brushed metal and upholstery
make “contemporary” readable without introducing more signs or moving any
props. Borrow the calm background hierarchy from A if B loses contrast. Keep
C distinct until a real side-by-side; this is a production recommendation, not
a substitute for the user’s choice.

## Review protocol

- Compare day with day and night with night. Record the exact build, asset
  manifest ID, variant, viewport and route. Render the same screenshot crops
  plus one actual walk–occlude–interact–enter clip for each candidate.
- Judge modernity/readability at 1×, not zoomed concept art. With interaction
  labels off, check whether participants can point to the door, sofa, lamp,
  counter, lift and guide. Watch planted feet, prop feet, aligned floor seams,
  shadow direction and left/right transitions at normal speed and slowed down.
- Compare assets byte-for-byte budget, requests/decoded texture sizes, first
  playable time and measured frame pacing under identical cache and settings.
  Keep physical-device results separate from browser emulation.
- Gate 1 packet must include accessible preview links, true screenshots/video,
  the production pipeline used, comparative tradeoffs and initial measured
  performance. Do not deploy production, modify normal gameplay or request
  approval based on a single still.
