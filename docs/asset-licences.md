# Asset licences

Every asset Tamga ships, where it came from and under what licence. This file mirrors
`apps/game/public/assets/manifest.json`; update both together (PRD §13).

## Rules

- Prefer **CC0**. **CC-BY** is allowed, with credit on the Credits screen. Fonts may be **SIL OFL 1.1**.
- **Never** NC (non-commercial), ND (no derivatives) or "personal use only" licences.
- Check each pack's licence page on the day it is downloaded, and save a copy of the licence text
  next to the files (`public/assets/<folder>/LICENSE-<pack>.txt`).
- Record every change made (recolouring to the glass, candle and ink palettes, crops, palette swaps).

## Fonts (loaded from Google Fonts, not bundled)

| Font | Use | Author | Licence | Verified | Changes |
|---|---|---|---|---|---|
| [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) | Display, headings, dialogue | Stefie Justprince; © 2021 The Pixelify Sans Project Authors | OFL 1.1 | 2026-12-07 | None |
| [Silkscreen](https://fonts.google.com/specimen/Silkscreen) | Labels, buttons, HUD | Jason Kottke; © 2001 The Silkscreen Project Authors | OFL 1.1 | 2026-12-07 | None |

Verified 2026-12-07 against `ofl/pixelifysans` and `ofl/silkscreen` in the
[google/fonts](https://github.com/google/fonts) repository: `METADATA.pb` lists licence "OFL" and the
designer above, and each `OFL.txt` is the standard SIL OFL 1.1 text. The fonts are served by Google
Fonts, not redistributed in this repository, so no licence copy is bundled.

## Art and audio

None yet. UI frames and buttons are drawn in CSS until the asset packs are chosen.

| File or folder | Pack | Source URL | Author | Licence | Changes |
|---|---|---|---|---|---|

## Original art (made for Tamga)

Planned: the TAMGA logotype, the tamga mark (16×16, 32×32), the wax-crack animation, Ledger's
VERIFIED stamp, the lamp glow and the five-seal letter. Licensed with the project.
