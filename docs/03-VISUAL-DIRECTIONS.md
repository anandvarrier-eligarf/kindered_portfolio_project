# Visual directions (exploration)

Goal: replace the safe "sage + serif + beige" wellness look with something people remember, without losing clinical trust.
Each direction is explored three ways: a Figma style tile + two key screens, a live coded theme (switchable in every app), and an app icon.

The current look stays as the baseline, **"Sage"**, for comparison.

---

## A. Letters: therapy as a conversation you write down
**Idea:** Paper, ink and margin notes. Grown-up, literate and warm, like a letter from someone who listened. The product's signature moments (intake, matching reasons, session summaries) are presented as handwritten-feeling notes in the margin.
**Best for:** parents, working adults, employers. **Risk:** can feel bookish or older to Gen Z.

| Token | Value |
|---|---|
| canvas (paper) | #F6F1E7 |
| surface | #FFFDF8 |
| subtle / rules | #EDE5D6 / #E2D8C6 |
| text primary (ink) | #1C1B33 |
| text secondary | #4E4B66 |
| text tertiary (icons) | #8C88A0 |
| primary (indigo ink) | #2E2C7A, hover #1F1E5C, on-primary #FFFFFF |
| primary soft | #E7E6F5 |
| accent (sindoor vermilion) | #D2462A; used sparingly: underlines, highlights, the dot in the logo |
| accent soft | #FBE5DE |
| family / campus / pride / work | #B7791F / #2E6FB7 / #8A4FB8 / #2F7A5B (soft: tinted 12% on paper) |
| danger / success | #B3261E / #2F7A5B |
- **Type:** display *Instrument Serif* (regular + italic for emphasis); UI *Instrument Sans* (400/500/600/700); annotations *Caveat* (margin notes, max 1–2 per screen).
- **Shape:** radius 6/10/14; hairline 1 px rules instead of shadows; cards are paper sheets with a faint bottom rule. Buttons are rectangles with radius 10, not pills.
- **Signature elements:** vermilion hand-drawn underline under key words; margin notes in Caveat with a small arrow; ruled-line texture in empty states; ink line illustrations (single stroke, 1.5 px).
- **Motion:** "ink writes on": text and underlines draw in left to right (stroke-dashoffset), 400–600 ms.
- **App icon:** paper-cream square, a large indigo serif italic lowercase **k**, with a vermilion dot like a full stop at bottom right.

## B. Dusk: a light left on for you
**Idea:** Most people reach out late at night. The app is a calm, dark room with one warm light (a lamp or diya glow). Night-first, with a "Dawn" light mode later. This is emotional, cinematic and very distinctive in the category.
**Best for:** students, queer users, anyone using it at 11 PM. **Risk:** dark UIs can feel heavy or "gaming"; needs excellent contrast and a light mode before launch.

| Token | Value |
|---|---|
| canvas (night) | #11132A |
| surface | #1B1E3B |
| surface raised | #252950 |
| rules | #31365F |
| text primary | #F4EFE6 |
| text secondary | #B7B5CF |
| text tertiary (icons) | #7F7DA0 |
| primary (lavender-indigo) | #6A61E0, hover #574FCC, on-primary #FFFFFF |
| primary soft | #2B2D5E |
| glow (marigold lamp) | #F4B860 (decorative glow, highlights, key numbers; text on glow = #1B1E3B) |
| accent rose | #EE97A8 |
| family / campus / pride / work | #F4B860 / #7FB2FF / #C59BFF / #6FD1B8 (soft = 16% on surface) |
| danger / success | #FF8A7A / #6FD1B8 |
- **Type:** display *Newsreader* (300/400, italic for emphasis, large and airy); UI *Manrope* (400/500/600/700).
- **Shape:** radius 14/20/28; no hard borders; layers separate by tone. Soft outer glow on the primary card.
- **Signature elements:** a marigold radial glow behind the most important element on each screen (next session, matched therapist); faint star-dust dots; "lamp" orb loader; time-aware greeting copy ("Still up? That's okay.").
- **Motion:** slow glow pulse (8 s), elements fade up from darkness, 500–700 ms.
- **App icon:** deep night-indigo square with a soft marigold glowing orb (lamp light) slightly below centre, a thin warm halo.

## C. Block print: human, repeated, imperfect
**Idea:** Inspired by Indian hand block printing (Sanganer, Bagru, Ajrakh): stamped motifs, indigo and natural dyes, slight imperfection. Each entry point gets its own motif. Warm, rooted, youthful and unmistakably Indian, without "ethnic" cliché if kept modern and sparse.
**Best for:** students, LGBTQIA+, families, the marketing site. **Risk:** pattern overload; must stay quiet inside clinical flows (patterns only on headers, empty states and celebrations).

| Token | Value |
|---|---|
| canvas (unbleached cotton) | #FBF3E4 |
| surface | #FFFFFF |
| subtle | #F4E7D0 |
| text primary (kohl) | #23180F |
| text secondary | #5A4A3D |
| text tertiary (icons) | #9A8775 |
| primary (neel indigo) | #2D3A8C, hover #212C70, on-primary #FFFFFF |
| primary soft | #E2E5F5 |
| accent (terracotta / geru) | #C2502F, soft #F8DDD3 |
| haldi (mustard) | #E0A526 |
| family / campus / pride / work | #C98A10 (haldi) / #2D3A8C (indigo) / #C0577E (rose) / #4C7A3F (leaf) |
| danger / success | #B3261E / #4C7A3F |
- **Type:** display *Bricolage Grotesque* (700/800, tight tracking, playful); UI *Figtree* (400/500/600/700).
- **Shape:** chunky: 1.5–2 px kohl outlines on cards and buttons, hard offset shadow (3 px 3 px 0 kohl), pill buttons, stamp-shaped badges (scalloped circle).
- **Signature elements:** motif set (haldi marigold for family, indigo eight-point star for campus, rose lotus for pride, leaf vine for work, 4-petal flower for the brand) used as small stamps, header borders and confetti on success; slight rotation (±2°) on stickers.
- **Motion:** "stamp": scale 1.15 → 1 with a tiny bounce, 250 ms; confetti of motifs on booking confirmed.
- **App icon:** cotton-cream square with an indigo 4-petal block-print flower and a terracotta centre, with slight print texture.

---

## Baseline: Sage (current)
Canvas #FBF8F3, sage #284F3B primary, clay #C4643F accent, Fraunces + Figtree, soft shadows, rounded 16–28. App icon: concentric sage rings on cream.

## How to compare (with users, not just opinions)
- 5-second test per direction on the Home and Matches screens: "What kind of service is this? Who is it for? Would you trust it with something personal?"
- Desirability: Microsoft Product Reaction Cards (pick 5 words).
- Show 2 directions to each participant, alternate order.
