# Kindred — therapy platform prototype

Working name; change it in `src/brand.ts`.

One React codebase holds all four products so a single link can be shared:

| Route | Product | Status |
|---|---|---|
| `/` | Portfolio hub | Done |
| `/app` | Customer app (mobile + desktop) | Done |
| `/therapist` | Therapist app | Next |
| `/admin` | Admin portal | Next |
| `/site` | Marketing website | Next |

## Run

```powershell
npm.cmd install
npm.cmd run dev      # http://localhost:5173 (also on your Wi-Fi IP for phone testing)
npm.cmd run build    # static output in dist/
```

## Stack
Vite, React 19, TypeScript, Tailwind CSS v4 (design tokens in `src/index.css`), Motion, Lucide icons.

## Structure
- `docs/` PRD and case-study material
- `src/data/` fictional therapists, concerns, reviews
- `src/lib/match.ts` transparent matching (every score produces a reason)
- `src/lib/intake.ts` rule-based stand-in for the AI intake assistant
- `src/apps/customer/` customer app screens
- `src/components/` shared design-system components and safety features

## Demo tips
- Profile → "Restart demo" clears local state.
- Typing a crisis phrase in the intake (e.g. "I want to end my life") opens the crisis sheet.
- Press Esc twice to quick-exit.
- `/_preview.html?entry=family` (dev helper) seeds demo data and shows four screens at phone size.

All people, reviews and registration numbers are fictional.
