# Modern Soft Chibi 3D · Art Bible

**Phase D00 · Design specification.** Nothing in this document is an implemented
asset, benchmark, user approval, or instruction to modify the default game.
The active batch remains [Next Action](../NEXT_ACTION.md). The approved product
renderer stays Phaser in 2.5D; the term “3D” describes volume and softness, not
a requirement to render meshes or change engines at runtime.

## The player should feel

“I am an adult in a real, lived-in city, and the local language helps me do
ordinary things.” Contemporary Beijing first: high-rise apartments, lift
lobbies, offices and logistics spaces, streets with curbs, store interiors and
recognizable Metro entrances. Historic areas can retain their architecture
when location-appropriate, but do not set the default art vocabulary.
Avoid pixel art, chunky low-poly, theme-park props, vintage palettes as a
default, toy-like heads or heavily outlined clip art.

## People and modular parts

- Start an adult-proportioned chibi at about **3–3.5 heads tall** as an art
  target, then test silhouette and details at the actual scene scale. Keep
  shoulders, hands and feet readable, heads expressive, and stance stable.
  Keep face age, skin tone and body shape options independent of gender.
- Sample cast: an adult man with short layered hair, an adult woman with a
  tied-back bob, and an adult building attendant in a clean uniform. Both
  players can wear matching types of clothes, and all three must be distinct
  in silhouette and color without relying on accessories to signal gender.
- Give each body a neutral base and retain one ground pivot and standard
  sockets for head/hair, hands, footwear and wearable accessories. Create
  front/back layers for hair and coats where needed. Use matched head turn,
  eye line, hair volume and folds across views. Customization here is
  preview-only; it does not add character creation or save fields.
- Capsule outfits: everyday tee/light jacket and sneakers; office shirt and
  tailored trousers; logistics vest, work trousers and suitable shoes;
  restaurant shirt and apron; padded winter jacket; breathable summer wear.
  Produce neutral, smile, surprised and concerned expressions. Prefer real
  adult styling and varied clothing color, not novelty costumes.

## World geometry, camera and scale

- Use the game’s projected ground transform, target an elevated three-quarter
  reading around 40° (within 35–45° subject to readability). Do not rotate
  independent props to suit the composition. In the A/B/C comparison, use the
  exact same projection parameters, geometry, camera path and viewport.
- Define ground `(x, y)`, apparent elevation separately; anchor a person at
  the planted sole midpoint and furniture at its floor-contact footprint.
  Preserve authored entity IDs and collisions. The art registry is display
  metadata, not a second source for collision or navigation.
- Treat size ranges as composition references, never collision values.
  Baseline: adult door clearly taller and wider than the player silhouette;
  sofa seats near knee height, desk near waist height, contemporary elevator
  panel within adult reach. Keep scale legible at 375px. Align floor tiles,
  rugs, curb edges and doors to the same axes. Put the backs of sofas, beds,
  cupboards or counters flush to the wall unless circulation has a reason to
  pass behind them. Prefer furnished edges with clear central aisles.
- Use split renders for walls, fore/aft tree masses, lamp posts, furniture,
  signage and door leaves. Keep solid footprints, interaction approach and
  occluding sprites separate. A foreground tree should cover a passing player
  only when physically in front; transparent cutaways should not erase the
  sense of room boundaries. Preserve readable doors and entrances as real
  objects, not floating arrows. No flattened background defines the map.

## Materials, light and composition

- Read the image at three distances: clear major shapes, distinct materials,
  small highlights. Use broad soft value transitions and restrained texture
  variation. Keep material cues physical: satin fabric, painted plaster,
  dark glass, brushed metal, stone, laminate and soft upholstery. No excessive
  chrome, neon, outlines, bloom, lens blur or signage bands.
- Day key: broad light from upper left in screen space; ambient cool fill.
  Night: toned-down ambient source with practical warm windows and lamps.
  Keep footprints and ambient occlusion fixed as the day/night treatment
  changes. Avoid artificial drop shadows baked into padded sprite rectangles.
- Use a separate soft ground shadow at the actor’s ground pivot. A short soft
  contact shadow belongs immediately under grounded objects and planted feet;
  a cast shadow extends in the common light direction. Reduce contact
  intensity on a raised foot, but do not translate the entire shadow with a
  raised sprite. Test near walls, rugs, floor seams and stair thresholds.
- Keep the HUD neutral and identical for A/B/C. Interactive focus may lift
  contrast on the real prop. Avoid constant floating markers; retain
  accessibility interactions. Use real, legible signage only where useful;
  verify any learner-facing Chinese rather than using generated pseudo-text.

## Environment packs

| Pack | Spatial cues and interaction objects |
| --- | --- |
| Street, apartments, park | Contemporary slab towers, real shop/lobby doors, curb, sidewalk and trees in the furnishing strip, benches, marked crossing and continuous paths. |
| Apartment | Sofa against the living-room wall; styled desk zone; clear bed/bath paths; small contemporary kitchen with an actual counter and readable appliances. |
| Workplace and logistics | Reception and workstations, dispatch or packing station, labels/hand scanner, staged boxes and clear pedestrian lane distinct from loading area. |
| Restaurant, café, supermarket | Service queue separate from seats and aisles; recognizable display case, counter, shelves, registers, tables, service doors and floor footprints. |
| Station | Contemporary gates and ticket machines at correct heights, stairs/lift, legible platform boundary and safe separated paths. |

## Animation and acceptance

- Production clips: idle, walk, run, sit, stand, talk, pick up, carry, open
  door, work, use phone and prop interactions. First prove idle and walk;
  posture clips need hand alignment with doors, furniture and tools, not just
  in-place poses. Use consistent framing in every cell; lock crop and pivot.
- Prefer eight direction sets where the art permits; at least four coherent
  directions in a clearly scoped pilot. Do not count mirroring as safe for
  asymmetric IDs, reversed signage, handed props or marked uniforms.
- Author walk at heel contact → flat plant → toe-off → swing. For every
  direction measure distance travelled per animation cycle and calibrate
  cadence to the game’s actor speed. Overlay projected foot contacts on a
  floor grid, capture the planted frames before the next heel strike,
  and measure the apparent movement of the grounded foot. A starting QA
  threshold is ≤2 logical px of planted-foot drift at comparison zoom, to
  be confirmed in browser, not a claim about current artwork. Check cuts
  between standing, walking and stopping; confirm no skating, popping,
  floating, sliding against wall collision or pass-through.
- Run stationary and moving checks at desktop and 375px, cross both axes,
  approach an NPC and object, pass in front of/behind an occluder, enter a
  court/door, test day/night and reduced motion. Verify hit areas, asset byte
  budget, transfer size, first playable time and rendering method before
  quoting performance. Report emulation and physical testing separately.
- Register source, license/usage terms, generation inputs/model if applicable,
  derivatives, sizes, alpha/pivot, scale, footprints and animation metadata.
  Preserve original sources separately from optimized files. No external
  generation call is permitted during gameplay.

Historical technical references: [UX art direction](../ux/ART_DIRECTION.md)
and [existing locomotion notes](../polish/CHARACTER_ANIMATION.md). Their prior
tests do not verify the new look. Use the [comparison](STYLE_COMPARISON.md) for
the fixed A/B/C design brief and [approval gates](../APPROVAL_GATES.md) for
the evidence and limits.

## Game-first UI/UX extension

D05/D06 define the integrated Lab HUD and interaction design in [GAME_FIRST_UX.md](GAME_FIRST_UX.md). Keep the comparison HUD identical across A/B/C; E1 must demonstrate both visual style and immersive UX before Gate 1. The default product stays unchanged until the later approvals.
