# UX08-B11 · London Tube platform preview

Open the London journey with `?londonTube=layered`. The platform has a real ticket kiosk and gate, tube carriage shells separated by a marked track zone, a seating bay, a way-out sign and a physical door to the café. Geometry is projected along the floor axes, with cabinet/chair footprints and a no-walk rail strip. The platform has its own muted navy and red palette.

All authored station IDs, Ellie and the English teaching dialogue remain intact. The portal still points to the café, and London's local progress remains separate from Beijing. The initial Tube view stays legacy without the opt-in flag. This does not simulate boarding a train.

Local Worker/D1: build/typecheck and lint passed, with 186 unit tests and eight Chromium desktop/375px cases. Case coverage: ticket kiosk and real exit frame, Ellie, separate London save, and bidirectional café regression. Actual gameplay: [desktop](evidence/desktop-tube-platform.jpg) and [375px](evidence/375-tube-platform.jpg). Physical mobile and WebKit remain unverified.
