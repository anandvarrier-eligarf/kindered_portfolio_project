# Case study: Kindred, therapy matched with care

> Working draft for a portfolio. Sections marked **[YOU]** need real research data from your interviews and tests. Never present assumptions as findings.

---

## 1. Overview
| | |
|---|---|
| Role | Product designer (end to end): research, strategy, service design, UX/UI, design system, prototyping |
| Timeline | [YOU] |
| Platforms | Customer app (mobile + desktop), therapist app, operations portal, marketing website |
| Tools | Figma (variables, components, prototype), React prototype with a shared mock backend |
| Outcome | Four connected, working prototypes; a design system; usability-tested flows [YOU: results] |

**One-line summary:** a therapy platform for India that gets people to a verified, well-matched human therapist quickly, explains why each therapist was suggested, and keeps people safe on shared phones and in a crisis.

## 2. Problem
- 10.6% of Indian adults have a mental illness and 84% get no treatment (NMHS-1).
- There are fewer than 1 psychiatrist per 100,000 people.
- In tier-1 cities, ~70% of students report moderate-to-high anxiety.
- Tele-MANAS has handled 42 lakh+ calls, so people do seek help when the door is easy to open.

**Existing private options fail people in specific ways** (from the competitive audit; validate with interviews):
1. **Choice overload or a black box.** Aggregators show long lists; subscription apps match you without saying why.
2. **Proxy booking ignored.** Parents book for children, yet no major product designs for consent and confidentiality between parent and teen.
3. **Identity risk.** Queer users need affirming care and discretion on shared phones; this is mostly served by niche apps.
4. **Employer fear.** Employees avoid EAPs because they worry the employer will know.
5. **Unsafe AI.** AI companions have failed to recognise emergencies (Common Sense Media rated Wysa "unacceptable" risk).

## 3. Goals
| Business objective | Metric | Target (hypothesis) |
|---|---|---|
| Reach care fast | Signup → first booking | < 10 min |
| Match well | Book one of top-3 matches | > 60% |
| Retain | 2nd-session rebooking | > 55% |
| Protect supply | Therapists above 85% capacity | < 10% |
| Reduce waste | No-show rate | < 8% |
| Be safe | Crisis flag → human contact | < 5 min |
| Grow B2B | Monthly active employees | 10%+ |

## 4. Constraints
DPDP Act 2023 + Rules 2025 (verifiable parental consent under 18, no tracking of minors, breach reporting), Mental Healthcare Act 2017 (confidentiality), RCI registration for psychologists, Telemedicine Practice Guidelines 2020 for psychiatrists, and AI regulation (Illinois WOPR Act 2025 as the reference: AI may support clinicians but must not deliver therapy). See PRD §6 for the product response to each.

## 5. Research
### 5.1 Methods
| Method | Participants | What it answers |
|---|---|---|
| Secondary research | Government data, NIMHANS, journals | Size of the problem, regulation |
| Competitive audit | Amaha, YourDOST, HopeQure, Pride Mantra, MindClan, Practo, BetterHelp, Talkspace, Wysa | Feature gaps, patterns |
| App-review mining | 300+ Play/App Store reviews of Indian competitors | Unprompted pain points |
| Survey | 50–100 across segments | Barriers, willingness to pay, device sharing |
| Interviews | 8–10 seekers (2 per segment) | Journeys, emotions, decision criteria |
| Therapist interviews | 3–4 psychologists | Supply-side pain points: notes, no-shows, payouts |
| Card sort + tree test | 10–15 | Information architecture |
| Usability testing | 5 per round × 2 rounds | Task success, ease, comprehension |

### 5.2 Screener (seekers)
1. Age band (13–17 via parent / 18–24 / 25–34 / 35–44 / 45+)
2. In the last 12 months, have you looked for help for stress, anxiety, low mood, relationships, identity or work pressure, for yourself or your child? (must answer yes)
3. Did you end up speaking to a counsellor or therapist? (mix of yes and no)
4. Who else uses your phone? (to recruit some shared-phone users)
5. Do you have access to counselling through an employer or college?
6. Languages you're most comfortable discussing feelings in
7. Optional: do you identify as LGBTQIA+? (to recruit 2 participants; always optional)
Exclude anyone currently in crisis; give every participant a resources card (Tele-MANAS 14416).

### 5.3 Interview guide (45 min)
- **Warm-up:** what a normal week looks like; who they turn to when things feel heavy.
- **The trigger:** "Tell me about the last time you thought you might need to talk to someone." What happened next?
- **Search:** where did they look; what made them trust or distrust a platform or therapist; what they compared.
- **Barriers:** cost, stigma, family, privacy, language, fear of being judged, time. Ask for a specific story, not opinions.
- **First session:** what they expected and felt; what made them come back or not.
- **Privacy:** who might see their phone; what they'd hide; how they'd feel if an employer or parent knew.
- **AI:** have they used ChatGPT or an app for feelings? What would they want AI to do or never do?
- **Wrap-up:** if they could change one thing about getting help.
Parents: replace with their child's journey and what they want to know vs. what the child should keep private.
Therapists: caseload, note-taking time, no-shows, platform fees, how matching should work, what an AI co-pilot must never do.

### 5.4 Synthesis
- Affinity map in FigJam → themes → insights written as **"We observed X, so we will Y."**
- Proto-personas first (labelled), then real personas after interviews. **[YOU]**
- Jobs to be done, e.g. "When I finally decide to talk to someone at 11 pm, I want to know who will understand me before I pay, so I don't have to tell my story five times."

### 5.5 Insights to test (hypotheses, not findings yet)
| Hypothesis | Design response | How it's tested |
|---|---|---|
| People don't trust a match they can't understand | "Why we suggested" reasons on every card; "How matching works" | Comprehension questions in usability tests |
| Paying ₹1,500+ for a stranger is the biggest hurdle | Free 15-min intro call; next session free after switching | Survey willingness to pay; intro-call uptake |
| Shared phones block young and queer users | Quick exit, discreet mode, neutral notifications | Interviews about device sharing |
| Parents want visibility; teens want privacy | Clear "what parents see / what stays private" model | Parent + teen interviews, therapist input |
| Employees fear employer visibility | Aggregate-only reports with a 10-person minimum | Interviews with employees |
| Therapists lose hours to notes | Consent-gated AI SOAP drafts, therapist signs | Therapist interviews, time estimate |

## 6. Strategy
**One clinical platform with a separate entry point for each audience**: Family, Campus, Pride, Work, Direct. Shared infrastructure (verification, matching, sessions, safety), different first steps, copy, defaults and payment.

**AI principles:**
1. AI supports people and never acts as the therapist.
2. Every AI output shows its reasoning.
3. Users can edit or skip any suggestion.
4. Low confidence or risk sends the user to a person.
5. AI note drafting needs the client's consent for each session.

## 7. Service design
### 7.1 Ecosystem
Seekers (individual, parent and child, student, employee), therapists, on-duty crisis counsellor, operations team, employers and colleges, government helpline (Tele-MANAS), payments (UPI).

### 7.2 Service blueprint: "first session"
| Stage | Customer action | Frontstage | Backstage | Support systems |
|---|---|---|---|---|
| Discover | Lands on site / employer email | Audience page, match demo | Campaigns, employer onboarding | CMS, CRM |
| Intake | Writes what's on their mind | AI topic extraction, crisis detection | Risk rules, crisis routing | Intake model, crisis desk |
| Match | Reviews 3 matches with reasons | Match cards, intro video | Ranking, availability sync | Matching service, calendar |
| Book | Picks slot, pays (UPI/credits) | Slots, payment, confirmation | Slot locking, payout ledger | Payments, notifications |
| Prepare | Gets reminders, messages therapist | Reminders, messages | Therapist sees intake | Messaging, notifications |
| Session | Waiting room, video/audio/chat | Session room | AI notes (consented), crisis button | Video, co-pilot |
| After | Rates, reads summary, homework | Summary, homework, check-ins | Note signing (48 h), quality monitoring | Notes, analytics |
| Continue | Rebooks or switches therapist | Rebook, "Not the right fit?" | Rematch, free next session | Matching, ops review |
**Fail points:** no slot in a preferred language; payment failure; therapist late; crisis disclosure; teen asks a parent not to be told.

### 7.3 Crisis protocol (cross-app)
Customer writes or answers something risky → crisis sheet shows Tele-MANAS 14416 immediately → optional callback request → flag appears on the ops crisis desk with a 5-minute SLA → on-duty counsellor assigns, calls, logs outcome → therapist notified → customer sees live status. This flow works end to end in the prototype.

## 8. Information architecture
- **Customer:** Home (next session, mood, homework, tools) · Find (matches, profiles) · Sessions (upcoming, past, notes) · Messages · Me (profile, privacy, safety plan, data rights). Plus check-ins, journal, articles.
- **Therapist:** Today · Schedule · Clients · Messages · Notes · Earnings · Availability · Settings.
- **Ops:** Overview · Crisis desk · Bookings · Therapists · Verification · Refunds · Employers · Clients · Audit log.
Validate with a card sort (customer) and tree test (5 tasks). **[YOU]**

## 9. Key flows
1. Onboarding → AI intake → matches → profile → intro call or booking → UPI payment → confirmation
2. Parent books for a child with consent
3. Session day: reminder → waiting room → session → rating → shared summary → homework
4. Crisis: disclosure → helpline + callback → ops crisis desk → resolution
5. Switch therapist: reason → rematch → free next session
6. Therapist: session → consent gate → AI SOAP draft → edit → sign → share summary
7. Ops: verification of a new therapist (registry check fails → request info)

## 10. Design
- **Lo-fi:** sketch the 7 flows on paper or in FigJam first; photograph them for the case study. **[YOU]**
- **Hi-fi:** Figma file "Kindred: Therapy Platform (Customer App)". Pages: Cover, Foundations (variables, type, spacing, motion, accessibility), Components (25+ components with variants), Mobile screens (25 frames in 3 flows), Desktop screens (6 frames), Prototype flows (flow map; 74 wired interactions, start point "Customer app — end to end").
- **Design system decisions:**
  - Sage as the primary colour (see §12).
  - A different accent for each entry point.
  - Fraunces serif for emotional moments, Figtree for the interface.
  - Calm motion on an 8-second breathing rhythm, with reduced-motion support.
  - AA contrast; ink-300 is used only for icons.
  - A "Discreet" variable mode that turns every accent into neutrals.

## 11. Usability testing
### 11.1 Setup
- **Format:** moderated remote (Google Meet, screen share), 45 min, think-aloud. Round 1 on the Figma prototype, round 2 on the coded prototype.
- **Participants:** 5 per round. Mix: 2 students, 1 parent, 1 employee, 1 LGBTQIA+ participant; at least 2 who share a phone.
- **Devices:** the participant's own phone (coded prototype link) for realism.
- **Consent and safety:** recorded consent, the option to skip any task, resources card at the end. Tasks use fictional scenarios; never ask about personal mental health history.

### 11.2 Tasks
| # | Scenario | Success criteria |
|---|---|---|
| 1 | "You've been anxious before exams and want someone who speaks Hindi. Find a therapist." | Reaches matches with Hindi applied in < 3 min |
| 2 | "Why was the first therapist suggested to you?" | Explains in their own words using the reasons |
| 3 | "Try a short free call before paying." | Books an intro call |
| 4 | "Book a video session tomorrow evening and pay with UPI." | Confirmation reached |
| 5 | "Something came up; move that session to another day." | Rescheduled, understands the 12-hour policy |
| 6 | "Your sibling is about to see your screen." | Uses quick exit within 5 s |
| 7 | (Parent) "Book for your 9-year-old. What will you be able to see?" | Completes consent; explains what parents see |
| 8 | "You feel the therapist isn't right for you." | Finds "Not the right fit?" |

### 11.3 Measures
- Task success (complete / with help / fail), time on task, errors
- Single Ease Question after each task (1–7)
- SUS after the session (target ≥ 75)
- Comprehension: can participants explain the matching reasons and the privacy promises?
- Trust: "How comfortable would you be booking here?" (1–7) with reasons
- Severity rating for each issue (cosmetic, minor, major, critical) → fix list → round 2

### 11.4 Results **[YOU]**
Table of tasks × participants, SEQ averages, SUS, top 5 issues with before/after screens.

## 12. Why sage green
- **Category:** most clinical and health apps use blue. Blue reads as "hospital and insurance" and loses distinctiveness.
- **Meaning:** green is associated with growth, recovery and calm. A desaturated sage avoids the "eco / organic" cliché and the alarm of bright green.
- **Function:** deep sage (#284F3B) on warm canvas passes AA for text and buttons; it pairs with warm clay for urgency (crisis) without using red for everything.
- **Inclusivity:** it is gender-neutral and does not compete with the entry accents (marigold family, periwinkle campus, violet pride).
- **Alternatives considered:** terracotta primary (warm but reads as warning next to crisis states), deep teal (closer to blue clinical), aubergine (premium, but low energy for teens). Worth testing as a brand A/B with users.

## 13. Outcomes and learning **[YOU]**
- What changed between rounds
- What you'd measure in a pilot (the KPIs in §3)
- What you'd do next: real-time video provider, payments integration, Hindi UI localisation, therapist supervision tools, a college pilot
