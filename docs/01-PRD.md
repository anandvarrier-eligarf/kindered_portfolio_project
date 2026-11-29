# Product Requirements Document — Therapy Platform (working name: Kindred)

> Working name only. The brand name lives in `src/brand.ts` and can be changed in one place.
> Status: v0.1 draft · Market: India-first · Owner: Anand Varrier

---

## 1. Problem

India has a large and mostly untreated mental health need:

- 10.6% of adults have a mental illness and 84% of them receive no treatment (NMHS-1, NIMHANS).
- There are fewer than one psychiatrist per 100,000 people.
- In tier-1 cities, ~70% of students in higher education report moderate-to-high anxiety.
- The free government helpline Tele-MANAS has handled 42 lakh+ calls in 20 languages, so demand exists.

Existing private platforms either leave people to choose a therapist from a long list (aggregators), or match them in a way they can't see or question. Almost none design for the reality that **a parent often books for a child**, that **queer users need verified affirming care**, or that **employees fear their employer will find out**.

## 2. Vision

One clinical platform with separate entry points for each audience. Every person reaches a verified, well-matched human therapist quickly, understands why that therapist was chosen, and feels safe the whole way through.

## 3. Audiences and entry points

| Entry point | Primary user | Payer | Key need |
|---|---|---|---|
| Family | Parent of a child (6–17) | Parent | Book for my child, stay informed without breaking their confidentiality |
| Campus | College student (18–24) | Student / college | Affordable, anonymous, fast during exam stress |
| Pride | LGBTQIA+ person | Individual | Therapist who will not pathologise identity; discretion on shared devices |
| Work | Corporate employee | Employer (EAP) | Use employer credits without the employer seeing names |
| Direct | Any adult | Individual | Find the right person, book, go |

Supply side: **Therapists** (clinical psychologists, counselling psychologists, psychiatrists). Operations: **Admins**.

## 4. Business objectives

| Objective | KPI | Prototype target (hypothesis) |
|---|---|---|
| Get people to care fast | Time from sign-up to first booked session | < 10 minutes |
| Match well | % users who book one of the top 3 suggested therapists | > 60% |
| Keep people in care | Second-session rebooking rate | > 55% |
| Keep therapists healthy | Therapists above 85% capacity | < 10% |
| Reduce waste | No-show rate | < 8% |
| Stay safe | Time from crisis flag to human contact | < 5 minutes |
| Grow B2B | Employer accounts, monthly active employees % | 10%+ engagement |

## 5. Revenue model (hypothesis, validate in research)

- B2C pay-per-session and 4/8-session packs. Therapist sets price within a band; platform takes a commission.
- B2B Work: per-employee-per-month fee plus pooled session credits.
- B2B Campus: annual institutional licence; students get subsidised sessions.

## 6. Constraints

| Area | Constraint | Product response |
|---|---|---|
| DPDP Act 2023 + Rules 2025 | Verifiable parental consent for under-18s; no tracking or targeted ads for minors; 72-hour breach reporting; business duties from 13 May 2027 | Family flow has a consent step; no analytics SDKs in minor accounts |
| Mental Healthcare Act 2017 | Right to confidentiality | Parent sees attendance and therapist summaries only when the child agrees |
| RCI registration | Clinical psychologists must be RCI registered | Admin verification queue; "Verified" badge only after licence check |
| Telemedicine Practice Guidelines 2020 | Rules for psychiatrists consulting remotely | Prescriptions only by psychiatrists, out of scope for prototype |
| AI in therapy (Illinois WOPR Act 2025 as reference) | AI must not deliver therapy or make therapeutic decisions | AI is used only for intake structuring, admin, and therapist note drafts with consent |
| Crisis risk | Platform cannot run emergency response itself | Crisis detection shows Tele-MANAS 14416 and a human escalation path at once |
| Shared devices | Teens and closeted users share phones | Quick-exit button, discreet app icon, neutral notification text |

## 7. Scope by app

### 7.1 Customer app (mobile + desktop) — MVP
1. Entry-point onboarding: who is this for, language, chosen name and pronouns
2. AI-assisted intake: free text → editable match criteria, with crisis detection
3. Match results with "why this match" reasons
4. Therapist profile: approach, languages, credentials, price, availability, reviews
5. Booking: slot, mode (video / audio / chat), payment or employer credits
6. Home: upcoming session, mood check-in, journaling prompt
7. Session room (simulated)
8. Profile and privacy: discreet mode, parental consent, data controls
9. Always-on: quick exit, crisis help

### 7.2 Therapist app — MVP
Onboarding and verification, availability, calendar, client list, session room, AI note co-pilot (consent-gated, therapist signs off), homework, earnings, caseload health.

### 7.3 Admin portal — MVP
Verification queue, bookings, disputes and refunds, crisis escalation log, employer accounts, analytics.

### 7.4 Marketing website — MVP
Home, one landing page per entry point, how matching works, for employers, for therapists, crisis resources.

### Out of scope (prototype)
Real payments, real video, prescriptions, insurance, real authentication.

## 8. AI principles

1. **Assist people, never act as the therapist.** AI structures, drafts and forecasts. Humans decide.
2. **Show the reasoning.** Every AI output says why, in plain language.
3. **Editable and skippable.** Users can change or ignore any AI suggestion.
4. **Fail toward people.** Low confidence or risk signals route to a human.
5. **Consent per use.** Session-note drafting needs the client's consent for each session.

## 9. Research plan (to be run by Anand)

| Method | Who | N | Output |
|---|---|---|---|
| Secondary research | — | — | Market sizing, regulation |
| Competitive audit | Amaha, YourDOST, HopeQure, Pride Mantra, MindClan, Practo, BetterHelp, Talkspace, Wysa | 9 | Feature matrix, gaps |
| App-review mining | Play Store / App Store reviews of Indian competitors | 300+ reviews | Complaint themes |
| Survey | All segments | 50–100 | Barriers, willingness to pay |
| Interviews | ~2 per segment + parents | 8–10 | Pain points, journeys |
| Therapist interviews | Psychologists | 3–4 | Supply-side pain points |
| Card sort / tree test | Mixed | 10–15 | IA validation |
| Usability testing | Mixed | 5 per round, 2 rounds | Task success, SEQ, SUS |

## 10. Open questions
- Final brand name
- Commission and price bands (validate in therapist interviews)
- How much a parent should see by default (validate with parents and therapists)
