# Build brief (shared by everyone working on this repo)

## Product
Kindred (working name): an India-first therapy platform. One React codebase holds four products that share one mock backend:

| Route | Product | Folder |
|---|---|---|
| `/app/*` | Customer app (mobile-first, also desktop) | `src/apps/customer/` |
| `/therapist/*` | Therapist app (desktop-first, works on tablet/phone) | `src/apps/therapist/` |
| `/admin/*` | Admin / operations portal (desktop) | `src/apps/admin/` |
| `/site/*` | Marketing website (responsive) | `src/apps/site/` |

Read `docs/01-PRD.md` for audiences, constraints and AI principles.

## Quality bar: "feels like a real product, not a school project"
- **No dead buttons.** Every visible control does something real: changes data, navigates, opens a dialog, or shows a clearly designed "coming soon" toast. If you can't make it work, remove it.
- **Real states everywhere:** loading (use `delay()` from the backend for ~400–900 ms on writes), empty, error, success, disabled, and confirmation for destructive actions.
- **Data flows across apps.** Read and write through `src/backend` so a change in one app shows up in the others live (localStorage `storage` events sync tabs and iframes).
- **Feedback:** toasts for completed actions, optimistic updates where sensible, undo for reversible actions.
- **Keyboard and accessibility:** semantic elements, labels, focus-visible, Esc closes dialogs, AA contrast. Use `text-ink-500` or darker for any readable text; `ink-300` is only for icons and dividers.
- **Motion:** purposeful and calm (`motion/react`), respect reduced motion (already global in CSS).
- **Realistic Indian context:** ₹ amounts, IST, Indian names, UPI, languages, DPDP/RCI references where relevant. All people are fictional.
- **Responsive:** check at 390 px and 1440 px wide.

## Architecture rules
- Backend: `src/backend/`.
  - `db.ts`: `useDb()` hook (whole DB, derive with `useMemo`), `update(draft => ...)`, `getDb()`, `uid()`, `now()`, `delay()`, `resetDb()`.
  - `types.ts`: all entities (Client, Booking, Message, Note, Homework, Assessment, Mood, JournalEntry, CrisisFlag, Notification, Application, Employer, Refund, Availability, Payout, AuditEvent).
  - `actions.ts`: shared selectors and actions (createBooking, cancelBooking, rescheduleBooking, sendMessage, markThreadRead, raiseCrisis, slotsFor, nextAvailable, pushNotification, audit, clientLabel, THERAPIST_SHARE, POLICY_HOURS).
  - `time.ts`: date helpers (fmtDay, fmtTime, fmtDayTime, fmtAgo, addDays, atTime, isSameDay, minutesUntil).
  - `seed.ts`: deterministic demo data (28 clients, ~10 weeks of bookings, today's schedule for therapist t3 Sana Qureshi, messages, notes, crises, applications, employers, refunds, payouts).
- Static therapist profiles: `src/data/therapists.ts` (`THERAPISTS`, `getTherapist`). Concerns and languages: `src/data/concerns.ts`.
- **Do not edit shared files** (`src/backend/*`, `src/data/*`, `src/components/*`, `src/index.css`, `src/App.tsx`, `src/brand.ts`) unless your task explicitly says so. Put new app-specific actions in your own folder (e.g. `src/apps/therapist/actions.ts`) using `update()` and the exported helpers. You MAY add brand-new files under `src/components/` if they are generic. Never rename or delete existing exports.
- Shared UI: `src/components/ui.tsx` (Button, Chip, Card, Avatar, TherapistBadge, VerifiedTick, SectionTitle, rupees, cn) and `src/components/Safety.tsx` (QuickExit, CrisisSheet).
- Tokens: Tailwind v4 theme in `src/index.css` (canvas, surface, sand-*, ink-*, sage-*, clay-*, family/campus/pride/work (+ -soft), danger, warning, success, shadow-soft, shadow-lift, font-serif = Fraunces, font-sans = Figtree).
- Each app's root component is the default export of its `*App.tsx` and uses nested `<Routes>` (it is mounted at `/<app>/*`).
- Icons: `lucide-react`. Charts: `recharts` (installed). Animation: `motion/react`.

## Environment (Windows): read this, it saves hours
- `npm.ps1` is blocked by execution policy: use `npm.cmd`. **Never use `npx`**; it can stall on an install prompt. Use `node_modules\.bin\tsc.cmd -p tsconfig.json` to type-check.
- The `execute_pwsh` shell echoes garbage and may run commands late. Redirect output to a file (prefix scratch files with `_` plus your app name, e.g. `_therapist_tsc.log`), then read it with the file-read tool. If the shell hangs, use a background process (control_pwsh_process) instead.
- A Vite dev server is already running at http://localhost:5173 with HMR. Do not start another one.
- Screenshots: `powershell.exe -ExecutionPolicy Bypass -File _shots.ps1 -Name <unique-name> -Query "seed=0&pages=/therapist,/therapist/schedule&w=1440&h=900" -Size "3000,960"`. The script loads `public/_preview.html`, which renders the listed routes in iframes of size w×h side by side, and writes `_shots/<name>.png`. Wait for the file to exist, then view it. `seed=0` keeps the current DB. Always visually check your work at desktop and mobile widths and fix what looks off.
- Delete your scratch files (exact names) when you're done. Do not commit; the lead will commit.
