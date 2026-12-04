# Style

Editorial-restraint, quiet-luxury lookbook & mobile-app aesthetic -- the opposite of a busy, neon, or ad-cluttered wardrobe app. A cool PORCELAIN off-white `#f5f4f2` ground (a calm near-neutral with a faint cool undertone, NOT warm ivory) carries near-black `#17161a` ink, muted `#6b6a72` secondary text, a `#e3e1dd` hairline, and white `#ffffff` surfaces. Because garment photos already carry rich natural color, keeping the chrome strictly neutral lets the clothes stand out like a curated editorial magazine. The single saturated element is a deep CLARET / OXBLOOD `#8a2233` accent, held to just a few touchpoints (a mono eyebrow, active category underline tick, primary CTA, and active OOTD/match indicator); everything else is strictly neutral. Type is a three-face system where hierarchy comes from FAMILY CONTRAST, size and weight rather than color: a high-contrast DISPLAY SERIF (`Newsreader`) for page titles and lookbook headers, a grotesk sans (`Inter` + system `PingFang TC`) for UI controls, filters, and garment names, and a MONOSPACE (`Space Mono`) reserved ONLY for uppercase eyebrow micro-labels, counts, dates, and wear metrics. The shape language is flat and refined -- `8px`-radius pill buttons, `12px`-radius cards, and a floating 'pixel-perfect embedded' product card lifted on a refined MULTI-LAYER soft shadow (a soft drop + a `0.5px` hairline ring + an inset top highlight, NO hard border) so it reads as embedded UI. No gradient anywhere, no second accent color, no glow -- whitespace-heavy, calm, expensive, editorial, precise.

## Spec

- **Ground & Surfaces**: `#f5f4f2` cool porcelain ground, `#ffffff` cards / bottom nav capsule / modal sheets, `#ededeb` neutral status chips.
- **Ink & Hairlines**: `#17161a` primary ink, `#6b6a72` muted secondary text, `#e3e1dd` hairline dividers.
- **Single Accent**: `#8a2233` deep oxblood only (active tab/filter underline, primary CTA, eyebrow micro-label, key highlight metric).
- **Typography**:
  - Display Serif: `Newsreader` (500 weight, tight `-0.02em` tracking) for editorial titles.
  - UI Sans: `Inter` + `PingFang TC` / system sans for all controls, garment labels, and chat/stylist copy.
  - Monospace: `Space Mono` strictly for uppercase eyebrow micro-labels (e.g., `124 ITEMS · CLOSET`, `TAIPEI 21°C`), dates, and numeric counters.
- **Elevation**:
  - `box-shadow: 0 2px 3px -1px rgba(0, 0, 0, 0.08), 0 0 0 0.5px rgba(23, 22, 26, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9);`
- **Prohibitions**: No gradients, no second accent color, no neon/glow effects, no decorative stock photos behind UI chrome.
