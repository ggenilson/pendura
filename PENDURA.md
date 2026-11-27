# Pendura — Full Product Specification

> **For Claude Code:** this document is the project's source of truth. Read all of it before writing code. Build in phases (section 14), one phase at a time, and do not move on until a phase meets its acceptance criteria. When unsure about traffic rules or the driving exam, **do not make things up**: leave a `TODO(instructor)` and keep going.
>
> **Language rule:** all code, comments, docs and commit messages are in **English**. The app's user-facing copy is in **European Portuguese (pt-PT)**, because the product launches in Portugal. Keep all UI strings in i18n files from day one.

---

## 0. One-line summary

**Pendura is a driving instructor in the pocket of whoever sits next to the learner.** A mobile app for learner drivers practising with a tutor (parent, grandparent…) under Portugal's new supervised-driving regime. It gives the practice a method: a staged plan, the hard spots around the exam centre, session logging, mock exams, and an AI assistant that prepares every session.

The name comes from Portuguese slang: the *pendura* is whoever rides in the front passenger seat — exactly where the tutor sits.

---

## 1. Context and why now

### 1.1 The tutor regime (Portugal)
- Decree-Law published on **5 June 2026** (DL 112/2026), in force since **5 July 2026**.
- **Tutor:** category B licence for at least 10 years (EU), or recognised in Portugal for 5 years and originally issued 10 years ago; no serious or very serious road offences or road crimes in the last 5 years; cannot be a driving instructor or examiner; **cannot be paid**; at most **5 learners per 10-year period**.
- **Learner:** must stay enrolled in a **driving school**, which notifies the tutor to the IMT (national transport authority) electronically before practice starts.
- **Practical exam:** can only be requested **at least 90 days** after that notification.
- **Assessment test** ("teste de aferição") at the school: optional. A learner who goes to the exam **without** it and **fails** must wait **4 months** before applying again through that route.
- **Restrictions:** no motorways or equivalent roads, no passengers, avoid peak traffic roads and times. Municipalities may close off areas.
- No legal minimum hours or km with the tutor. No mandatory logbook.
- `TODO(confirm)`: some sources say the learner must complete the common road-safety module before practising. Confirm before writing onboarding.

### 1.2 The pain
- About **30%** fail the practical exam (AMT, 2019–2022); ~36% in the Porto metropolitan area.
- A licence costs **€690–800** in Porto/North and **€600–700** in Lisbon (2026). Each failed attempt adds **€150–300**.
- The tutor **can drive but cannot teach** and does not know what the examiner looks for. The learner spends at least 90 days practising **with no plan**.
- No app for this exists in Portugal (research, November 2026).

### 1.3 What we are NOT
- Not a tutor marketplace (paying tutors is illegal).
- Not a 3D simulator or a game.
- Not driving-school management software, and no IMT integration.
- We do not promise "the exam route" (routes are not public). We show typical streets and hard spots in the area.

---

## 2. Users

| Persona | Who | Wants | How they use it |
|---|---|---|---|
| **Learner** (primary) | 18–25, first licence, phone always in hand | Pass first time, spend less | Account owner. Sees plan, progress, map, assistant |
| **Tutor** | Parent/grandparent, 40–70, not comfortable with apps | Know what to teach, not look foolish | Joins as the learner's guest. Tutor Mode: large text, few buttons |
| **School** (phase 3) | Driving school owner/front desk | Sell assessment tests and extra lessons | Web dashboard |

**Design rule for the tutor:** everything the tutor touches has text ≥17 pt, targets ≥56 pt and at most 2 decisions per screen.

---

## 3. Product principles

1. **Safety first.** Nothing asks for the driver's attention. The app knows when the car is moving and hides everything but the bare minimum.
2. **Method, not information.** Every screen answers "what do we do now?".
3. **Genuinely beautiful.** See section 6. Award-level app quality, not a weekend project.
4. **Honest.** We never promise a pass. Readiness is an estimate and says so.
5. **Offline-first.** Cars, garages and tunnels have no signal. A session log is never lost.
6. **European Portuguese UI** everywhere (carta, condução, travar, embraiagem, rotunda, passadeira, pisca). Never Brazilian Portuguese.

---

## 4. Features

Priorities: **P0** = MVP (phases 1–2), **P1** = phase 3, **P2** = later.

### 4.1 Onboarding (P0)
1. Welcome screen with animation (a car leaving a roundabout, line style; Lottie or Reanimated + SVG).
2. Sign up: Apple, Google, or email magic link (Supabase Auth).
3. Questions (one per screen, with a progress bar):
   - Name
   - Do you have a tutor? (Yes / Not yet → explain tutor requirements)
   - Date the school notified the tutor to the IMT (or "not sure yet") → computes the **earliest exam date** (+90 days)
   - Driving school (free text in v1; list in phase 3)
   - Exam centre (list; v1 covers only the Porto district, see 4.4)
   - Manual or automatic gearbox
   - How confident are you behind the wheel? (Never driven / Driven a little / Fairly confident) → sets the starting stage
4. Invite the tutor: generates a link/QR. The tutor opens it and is linked to the learner (in v1 the tutor may use a web version of Tutor Mode without installing).
5. Mandatory safety notice with checkbox: "I don't use my phone while driving. The tutor only uses the app with the car stopped or the phone in a holder."

**Acceptance:** onboarding completed in < 90 s; data saved; earliest exam date correct.

### 4.2 Home / Learner dashboard (P0)
- Greeting + tutor's name.
- **Progress card:** current stage (n of 8), animated progress ring, sessions, km, hours.
- **Exam countdown:** "You can take the exam in 41 days" (or "You can take the exam now").
- **Readiness:** 0–100 gauge (see 4.7), with colour and a sentence.
- **Today's session** (main, large card): generated by the assistant or the plan. "Start session" button.
- Most frequent recent mistakes (3 chips).
- Tab bar: Home · Plan · Código (theory) · Map · Exam · Profile (Profile may move to the Home header to keep 5 tabs).

### 4.3 Staged practice plan (P0)
8 sequential stages. Each stage has: goal, what the tutor should watch, common mistakes, exercises, criterion to advance, and recommended number of sessions. **Content is a draft and must be validated by a certified instructor before launch (`TODO(instructor)`).**

| # | Stage | Focus | Advance when |
|---|---|---|---|
| 1 | Getting to know the car | Driving position, mirrors, pedals, starting and stopping in an empty car park | 3 smooth starts and stops in a row |
| 2 | Clutch and gears | Biting point, changing up/down, hill starts (manual) | Hill start without rolling back or stalling, 3 times |
| 3 | Quiet streets | Lane position, speed, signs, looking ahead | 20 min with no tutor intervention |
| 4 | Junctions and priority | Right-hand priority rule, STOP, giving way, pedestrian crossings | Zero serious priority mistakes in 2 sessions |
| 5 | Roundabouts | Lane choice, signalling on exit, mirrors | 10 roundabouts in a row with no serious mistake |
| 6 | Parking and manoeuvres | Parallel parking, reversing, turning around, angled parking | Each manoeuvre 3 times without touching the kerb |
| 7 | City traffic | Lane changes, traffic lights, pedestrians, blind spot | 30 min in the city with ≤2 minor mistakes |
| 8 | Exam preparation | Exam-area route, mock exams | 2 mock exams in a row with no serious mistakes |

- Future stages are locked but visible; the learner can unlock manually after confirming ("does your tutor agree?").
- Each stage has a page of plain-language tips for the tutor ("Don't shout. Warn before, not during.").

### 4.4 Exam-area map (P0)
- **MapLibre** map with OpenStreetMap tiles (custom dark style, see 6.6). **Never** use Google 3D Tiles or Street View (their licence forbids deriving data and caching).
- Pick an exam centre → map centres on it and shows **critical points** around it (~3 km radius).
- Point types: multi-lane roundabout, mini-roundabout, uncontrolled junction, uphill STOP, dangerous crossing, hidden sign, road narrowing, school zone.
- Each point: name, type (icon + colour), short description, tip, related stage, optional photos (phase 2).
- **Practice routes:** 2–4 routes per centre chaining critical points (5–10 km), with distance, duration and included points.
- **Restrictions enforced:** routes never use motorways or equivalent roads (filter `highway=motorway|trunk` and equivalents in OSRM/GraphHopper, or hand-drawn routes in v1).
- Peak-hour warning (07:30–09:30, 17:30–19:30) when starting.
- **v1:** points and routes are **hand-curated** in one JSON/GeoJSON file per centre (`data/exam-centers/porto-*.geojson`), starting with **2–3 exam centres in the Porto district**. Format in section 9.4. `TODO(validate)`: confirm with local instructors.
- User-submitted points: P2, moderated.

### 4.5 Practice session (P0)
Flow:
1. **Before:** pick stage/route (or accept "Today's session"). 3-item pre-drive checklist (phone in holder, mirrors, seatbelt).
2. **During (Drive Mode):**
   - Dark, almost empty screen: time, km, next route instruction (if any) in huge type.
   - Background GPS (`expo-location` + `expo-task-manager`) records path, speed, duration. Works with the screen locked.
   - If speed > 5 km/h: **block** every interaction except "Log mistake" (huge button for the tutor) and "End". The assistant is unavailable.
   - Optional voice navigation (`expo-speech`, pt-PT voice) for the route.
   - Log mistake: large tap → bottom sheet with categories (opens only when stopped, or after the tutor confirms they are the passenger). Stores the GPS position of the mistake.
3. **After:**
   - Animated summary: map with the path drawn, km, duration, average speed, mistakes on the map.
   - Tutor rates in 10 s: 3 questions on a 1–5 icon scale (**no emojis in the UI**).
   - Tutor's voice or text note → the assistant summarises it (4.8).
   - Progress and readiness update.
- **Offline:** everything is stored locally (SQLite via `expo-sqlite`) and synced to Supabase when online.
- **Battery:** `Balanced` accuracy with a 10 m distance filter; warn when battery < 20%.

**Acceptance:** a 30-min session with the screen locked records the full path on iOS and Android; without signal it syncs later with no duplicates.

### 4.6 Mock exam (P0)
- Dedicated Tutor Mode screen. The learner drives the exam-area route (or a free route) for 25–40 min.
- Categories follow the **official IMT practical-exam grid** (IMT Despacho of 30/11/2021). Full list, item descriptions and failure rules are in **`docs/imt-exam-reference.md`** — use it as the source. Areas: Domínio do veículo, Regras e sinalização, Segurança na condução, Manobras (M01–M07). Show item names in pt-PT exactly as officially named, each with a plain-language tip for the tutor.
- Each item: **Fault** and **Eliminatory** buttons (targets ≥56 pt), plus a dedicated **Stall** counter.
- Outcome mirrors the real rules (RHLC art. 60): fail on any eliminatory fault (danger, serious/very serious offence, collision, examiner intervention), **10 faults in total**, **3 faults in the same item/manoeuvre**, or **more than 3 stalls**. Live counters: total (x/10), worst item (x/3), stalls (x/3).
- Includes an **independent driving** segment (drive to a destination using the app's navigation), as in the real exam.
- Intro screen reminds the tutor not to give instructions during the mock exam (in the real exam that is a cause of failure).
- End: result ("Would pass" / "Would fail: <reason>"), faults on the map, recommendations linked to practice stages.
- Recommendation rule: any fail in the last 2 mock exams → recommend the **school assessment test** before the exam, explaining the 4-month rule.
- Mock exam history with a progress chart.

### 4.7 Readiness (P0)
0–100 score, computed locally (put the function in `packages/shared` with unit tests):
- 40% plan progress (stages completed)
- 35% last 2 mock exams (serious mistakes weigh heavily; 1 serious removes at least 30 points)
- 15% volume (km and hours, diminishing returns after ~300 km / 25 h)
- 10% consistency (sessions in the last 3 weeks)
- Always show: "This is an estimate, not a guarantee."
- Bands: 0–49 "Not yet" (orange), 50–79 "Almost there" (amber), 80–100 "Ready for the assessment test" (teal).

### 4.8 Pendura Assistant (P0, phase 2)
AI instructor to prepare and review sessions. **Never available while the car is moving.**

Capabilities:
- **Today's session:** "We have 40 minutes, what should we do?" → uses the current stage, recent mistakes and exam centre to propose a goal, a route and what the tutor should watch.
- **Post-session summary:** takes the tutor's voice/text note (transcription via an edge function), extracts mistakes by category, updates the log, and says in 3 sentences what went well and what to practise next.
- **Questions:** traffic and exam rules. Answers are **grounded** in a curated corpus (Portuguese Highway Code, tutor-regime rules, the official exam grid and IMT's public theory question bank — see `docs/imt-exam-reference.md`) via RAG; must **cite** the article and, when unsure, say "ask your school instructor".
- **Tutor coaching:** "She gets nervous on hills, how do I help?" → teaching tips.
- **Readiness explained:** "Why am I at 62?".

Implementation:
- Model via the Anthropic API (Claude), called **only** from a Supabase Edge Function (the key never reaches the client).
- System prompt in pt-PT with a persona: experienced, calm, direct instructor; short sentences; never condescending.
- Tools exposed by the edge function: `get_student_progress`, `get_recent_sessions`, `get_recent_errors`, `get_exam_center_points`, `search_rules` (RAG), `propose_training_plan`.
- Limits: 30 messages/day for paid learners, 5/day free. Track cost per user.
- Streaming responses; chat UI with bubbles and quick-suggestion chips.
- Guardrails: refuses out-of-scope requests; never encourages breaking the regime's restrictions; never says "you will definitely pass".

### 4.9 Profile and settings (P0)
- Learner details, linked tutor (remove/change), school, exam centre, gearbox.
- IMT notification date (editable) and earliest exam date.
- Export the session log as PDF (useful to show the school).
- Notifications: practice reminder, "you can now take the exam", 7-day inactivity.
- Delete account and data (GDPR).
- Theme: dark by default; light available.

### 4.10 Payments (P0, phase 2)
- **Free:** stages 1–3, unlimited session logging, 1 mock exam, assistant 5 msgs/day.
- **Pendura Complete — €19.99 one-off** (access until the licence or 12 months): all stages, exam-area map and routes, unlimited mock exams, readiness, assistant 30 msgs/day, PDF export.
- In-app purchases via **RevenueCat** (Apple/Google require IAP for digital content). Beautiful paywall (see 6.8), shown when opening paid content and after the 3rd session.
- Promo codes for partner schools (phase 3).

### 4.11 School dashboard (P1 — phase 3)
Web app (Next.js) in the same monorepo:
- List of the school's learners using Pendura (with the learner's consent): stage, sessions, last mock exam, weak spot, earliest exam date.
- Actions: offer extra lessons (e.g. "2 roundabout lessons"), book the assessment test. The learner receives the offer in the app.
- Invite/offer codes for learners.
- Model: commission per assessment/lesson sold, or €3–5 per active learner.
- Notifying the tutor to the IMT **stays in the IMT portal**, outside the app.

### 4.13 Theory study with gamification (P0, phase 2)
Help the learner pass the **theory (código) exam** too, Duolingo-style. Also the main free acquisition hook: anyone studying for the theory exam can use it, and later convert to the practical/tutor features.

**Data (already built):**
- `data/theory/questions.json`: **4,880 questions** parsed from the 14 official IMT PDFs (3,774 flagged as category B by keyword heuristics), each with options, topics and one image (`data/theory/images/`, 2,077 unique images). Parser: `scripts/theory/parse_imt_pdfs.py` + `classify_questions.py`.
- **IMT does not publish the correct answers.** `scripts/theory/suggest-answers.mjs` drafts answers + pt-PT explanations with Claude vision (`answer_status = 'ai_suggested'`, low confidence → `'disputed'`). An instructor must verify before marking `'verified'`. Show a small "Resposta em revisão" badge on non-verified questions and a "Reportar erro" button on every question.
- Schema, RLS, scoring functions and seeds: `supabase/migrations/20261127010000_theory.sql`. Upload: `scripts/theory/upload-theory.mjs` (service role key from the local shell only).
- Learners only ever see questions whose answer is `ai_suggested` or `verified` (enforced by RLS).

**Study modes:**
- **Lição do dia** (daily lesson): 10 questions mixing due review cards and new ones.
- **Por tema**: pick a topic (Sinalização, Prioridade, Rotundas, Velocidade…); progress bar per topic.
- **Revisão inteligente**: spaced repetition (Leitner boxes 1–5, due after 0/1/3/7/16 days) — wrong answers come back sooner.
- **Exame simulado (teoria)**: 30 random category B questions, timed, pass with ≤3 wrong (format used by existing apps: 30 questions, at least 27 correct — `TODO(confirm)` with IMT). No feedback until the end, then full review.
- **Desafio relâmpago** (P2): 60 s, as many as possible.

**Question screen:** image large on top (tap to zoom), question, 2–4 big option buttons. After answering: instant colour + haptic, explanation and legal reference, "Seguinte". Never show an unverified answer as absolute truth.

**Gamification (server-side, anti-cheat — all scoring via `submit_theory_answer`, `start/finish_theory_mock_exam`):**
- **XP:** +10 per correct answer, +5 for fixing a previously missed card, mock exam: +5 per correct, +50 if passed.
- **Levels:** level n needs 50·n·(n−1) XP (L2 = 100, L3 = 300, L4 = 600…). Level-up celebration screen.
- **Daily goal:** 20/50/100/150 XP (learner picks). **Streak** counts days the goal is met; up to 2 **streak freezes** earned by hitting the goal 7 days in a row (P2).
- **Achievements:** seeded list (first answer, 100/500 correct, 3/7/30-day streaks, topic mastery, first mock pass, 3 passes in a row, perfect mock). Unlock animation + badge shelf in Profile. `TODO`: function/trigger that awards achievements.
- **Weekly league:** leaderboard of weekly XP (first name only), opt-out in settings. `theory_weekly_leaderboard()`.
- **Readiness for the theory exam:** % of category B questions in box ≥4 + last 3 mock results → "Pronto para o exame de código" when ≥3 mocks passed in a row.
- **Countdown** to the theory exam date (optional).
- Design: same "road at night" system; XP and streak in the header of the Theory tab; streak flame in amber; celebrations short and skippable; never punish (no hearts/lives that block studying).

**Navigation:** new tab **Código** (Theory) between Plan and Map: home (streak, daily goal ring, continue lesson, topics grid, mock exam), topic/[id], lesson, mock/[id], result, leaderboard, achievements.

**Monetisation:** theory study is **free** (acquisition). Advanced stats and unlimited mock exams can be part of Pendura Complete. Legal: see `docs/imt-exam-reference.md` §4 — theory content from IMT stays free until IMT authorises otherwise; cite "Fonte: IMT" on every question.

### 4.12 Out of scope (do not build)
3D simulation, IMT integration, tutor marketplace, certified invoicing, user-to-user chat, motorway driving.

---

## 5. Screens (navigation map)

```
(auth)
  welcome → sign-in → onboarding/[step] → invite-tutor
(tabs)
  index (Home)
  plan            → plan/[stageId]
  theory          → theory/topic/[id] · theory/lesson · theory/mock/[id] · theory/result/[id] · theory/leaderboard · theory/achievements
  map             → map/point/[id] · map/route/[id]
  exam            → exam/run · exam/result/[id] · exam/history
  profile         → settings · export · delete-account
session/
  prepare → drive (Drive Mode, full screen) → summary/[id]
assistant/        (full-screen modal, chat)
paywall           (modal)
tutor/            (Tutor Mode: simplified layout, large text)
  join/[code] · home · mark-error · exam-run
```

---

## 6. Design — it has to be REALLY beautiful

Quality references: Apple Fitness, Strava, Things 3, Linear, Revolut, Duolingo (celebrations only). Nothing generic, nothing template-like.

### 6.1 Visual direction
**"Road at night."** Deep dark background, a warm amber accent like a traffic light or indicator, teal for success, soft red for serious mistakes. Generous whitespace, large confident typography, cards with subtle depth, physical (spring) animations. Feeling: calm, safe, premium.

### 6.2 Colour tokens (dark theme, default)
| Token | Hex | Use |
|---|---|---|
| `bg` | `#0B0F14` | Background |
| `surface` | `#141A21` | Cards |
| `surfaceRaised` | `#1B232C` | Raised cards, sheets |
| `border` | `#26303B` | Subtle dividers |
| `text` | `#F2F5F7` | Primary text |
| `textMuted` | `#A3ADB6` | Secondary (≥4.5:1 contrast on surface) |
| `accent` | `#F5B93D` | Amber: primary actions, progress |
| `accentPressed` | `#E0A52B` | |
| `onAccent` | `#0B0F14` | Text on amber |
| `success` | `#5FD3B5` | Done, ready |
| `danger` | `#FF8A7A` | Serious mistake |
| `warning` | `#FFB86B` | Minor mistake, caution |
| `info` | `#8FB8FF` | Info, uphill points |

Light theme: derive equivalents with the same contrast (background `#F7F5F0`, accent `#C98A0E`). Test the contrast of every pair (WCAG AA).

### 6.3 Typography
- Headings and numbers: **Space Grotesk** (700/500) — big progress numbers, km, readiness.
- Body: **Inter** (400/500/600).
- Scale: 34 / 28 / 22 / 17 (body) / 15 / 13. Hero numbers 48–64 with `fontVariant: ['tabular-nums']`.
- Load with `expo-font`; support Dynamic Type up to 1.3x without breaking layouts.

### 6.4 Spacing, shape, depth
- 4 pt grid; 20 pt side margins.
- Radii: 12 (buttons), 16 (cards), 24 (sheets), 999 (chips).
- Near-invisible shadows + 1 px `border`; the main card gets a very subtle amber glow (radial gradient at 6% opacity) — **no** flashy gradients.
- Icons: **Lucide** (2 px stroke), never emojis.

### 6.5 Motion and feedback
- `react-native-reanimated` 3 + `react-native-gesture-handler`.
- Screen transitions with springs (damping 18, stiffness 180).
- Progress ring fills when Home opens; numbers count up.
- Buttons scale to 0.97 on press + light haptic (`expo-haptics`).
- Logging a mistake: `warning` haptic (minor) or `error` haptic (serious).
- Completing a stage: subtle amber/teal confetti + `success` haptic + optional short sound.
- Session summary: the path draws itself on the map in 1.2 s.
- Skeletons instead of spinners. Respect "Reduce Motion".

### 6.6 Map
- Custom dark MapLibre style: blue-grey roads, amber routes with a dark outline, very dark blue water, labels in `textMuted`.
- Custom markers per point type (coloured circle + Lucide icon), with clustering.
- © OpenStreetMap attribution always visible.

### 6.7 Drive Mode and Tutor Mode
- Drive Mode: `#000` background, only 3 elements, 40+ pt text, screen kept awake (`expo-keep-awake`).
- Tutor Mode: text ≥17 pt, buttons ≥56 pt, maximum contrast, plain language.

### 6.8 Screens that must impress
1. Welcome/onboarding (first impression).
2. Home with the progress ring, exam countdown and "Today's session" card.
3. Session summary (animated map).
4. Mock exam result.
5. Paywall: benefits with icons, big price, "one-off payment, no subscription", social proof only once real data exists.

### 6.9 Accessibility
VoiceOver/TalkBack on every element, `accessibilityLabel` on icon buttons, targets ≥44 pt (≥56 in Tutor Mode), colour is never the only cue (icon + text).

---

## 7. Tech stack

| Layer | Choice |
|---|---|
| App | **Expo** (latest stable SDK) + **React Native** + strict **TypeScript** |
| Navigation | **Expo Router** (file-based) |
| Styling | **NativeWind** (Tailwind) with the section 6 tokens, or StyleSheet + a typed theme — pick one and stick to it |
| Animation | Reanimated 3, Gesture Handler, Moti (optional), Lottie |
| Server state | TanStack Query |
| Local state | Zustand |
| Offline data | expo-sqlite (Drizzle ORM) with a sync queue |
| Maps | `@maplibre/maplibre-react-native` + OSM tiles (MapTiler/Stadia/Protomaps, own account) |
| GPS | expo-location (background) + expo-task-manager |
| Voice | expo-speech (pt-PT TTS); transcription via edge function |
| Backend | **Supabase** (Postgres + PostGIS, Auth, Storage, Edge Functions, RLS) |
| AI | Anthropic API (Claude), only from an Edge Function |
| Payments | RevenueCat |
| Notifications | expo-notifications |
| Analytics | PostHog (no precise location data) |
| Errors | Sentry |
| Tests | Jest + React Native Testing Library; Maestro for E2E |
| CI/CD | EAS Build + EAS Update; GitHub Actions for lint/test |
| Quality | ESLint, Prettier, `tsc --noEmit`, Husky pre-commit |

### 7.1 Monorepo layout
```
pendura/
  apps/
    mobile/            # Expo app
      app/             # Expo Router
      src/
        components/    # Reusable UI (Button, Card, ProgressRing…)
        features/      # onboarding, plan, map, session, exam, assistant, paywall
        lib/           # supabase, db, location, analytics
        theme/         # tokens, typography
        content/       # stage plan, checklist (pt-PT copy, versioned)
        i18n/          # pt-PT.json (and en.json for future)
    web/               # (phase 3) Next.js school dashboard + landing page
  packages/
    shared/            # types, zod schemas, readiness calculation
  supabase/
    migrations/
    functions/         # assistant, transcribe, revenuecat-webhook
    seed/
  data/
    exam-centers/      # Curated GeoJSON per exam centre
  docs/
```

---

## 8. Security, privacy and legal

- **GDPR:** location data is sensitive. Explicit consent for GPS; clear purpose; the learner can delete sessions and the account; data export. Store paths at reduced precision after 90 days. Privacy policy and terms (in pt-PT) before launch. Prepare a data protection impact assessment (DPIA).
- **Age:** 18+ only (the regime applies to adult category B candidates). Confirm age at onboarding.
- **RLS** on every table: learners see their own data; tutors only see the learner they are linked to; schools only see learners who consented.
- **Road safety:** interaction blocked while moving; onboarding notice; never suggest motorway routes; disclaimer: "Pendura does not replace the driving school or the tutor."
- **Liability:** content validated by a certified instructor; terms limit liability; critical points are informational only.
- Keys (Anthropic, RevenueCat secret, service role) only in Edge Functions / EAS env vars. Never in the client or the repo.

---

## 9. Data model (Supabase / Postgres + PostGIS)

```sql
profiles (id uuid pk = auth.uid, role text check in ('student','tutor','school'), name, birth_year int, created_at)
students (id pk → profiles, school_name text, school_id uuid null, exam_center_id uuid, gearbox text check in ('manual','automatic'),
          imt_notified_at date null, min_exam_date date generated, current_stage int default 1, plan text default 'free', purchased_at timestamptz)
tutor_links (id, student_id, tutor_id null, invite_code text unique, status text, created_at)
exam_centers (id, name, district, location geography(point), active bool)
critical_points (id, exam_center_id, type text, name, description, tip, stage int, location geography(point), photos text[])
training_routes (id, exam_center_id, name, distance_m int, duration_s int, geometry geography(linestring), point_ids uuid[])
sessions (id, student_id, tutor_id, stage int, route_id null, started_at, ended_at, distance_m int, duration_s int,
          avg_speed_kmh numeric, path geography(linestring), tutor_rating int, notes text, ai_summary text, client_id text unique)
session_errors (id, session_id, category text, severity text check in ('minor','serious'), location geography(point), created_at)
mock_exams (id, student_id, session_id, minor_count int, serious_count int, result text, created_at)
stage_progress (student_id, stage int, sessions_done int, completed_at, primary key (student_id, stage))
assistant_messages (id, student_id, role text, content text, tokens_in int, tokens_out int, created_at)
schools (id, name, vat_number, city, contact)        -- phase 3
school_students (school_id, student_id, consent_at)  -- phase 3
offers (id, school_id, student_id, type text, description, price_cents, status) -- phase 3
```

### 9.4 Critical points format (curated GeoJSON)
```json
{
  "type": "FeatureCollection",
  "examCenter": { "id": "porto-example-center", "name": "[Exam centre]", "district": "Porto", "lat": 0, "lng": 0 },
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Point", "coordinates": [-8.61, 41.15] },
      "properties": {
        "type": "multi_lane_roundabout",
        "name": "[Roundabout name]",
        "description": "Rotunda com duas vias à entrada.",
        "tip": "Escolhe a via conforme a saída e sinaliza antes de sair.",
        "stage": 5
      }
    }
  ]
}
```
Coordinates and names are **placeholders**: fill them with real data validated by Porto instructors. Do not invent real locations. (`description` and `tip` are user-facing, hence pt-PT.)

---

## 10. Content and tone of voice (UI copy, pt-PT)

- European Portuguese, informal "tu", short sentences, calm and encouraging, never childish.
- Examples: "Boa. Hoje treinamos rotundas." · "Erro grave: prioridade. Acontece a todos — vamos treinar isto." · "Ainda não estás pronta para o exame. Faltam-te 2 simulados sem erros graves."
- All copy lives in `pt-PT.json` from the start, so pt-BR/en can be added later.

---

## 11. Business model and projected revenue

> **Note:** these are **estimates** based on November 2026 research, not guarantees. There are no public numbers yet on tutor-regime adoption. Revisit with real validation data.

### 11.1 Market
- ~150–240k category B practical exams per year (AMT: 201k in 2019, 239k in 2022); ~100k unique candidates/year (estimate).
- If 3–8% choose a tutor → **3,000–8,000 families/year** (estimate).
- ~1,085 driving schools (AMT, 2022).

### 11.2 Price and unit economics
| Item | Value |
|---|---|
| B2C price | €19.99 one-off |
| Apple/Google fee (Small Business Program) | 15% → **~€17 net** before VAT |
| VAT (23%, if applicable) | ~€3.2 → **~€13.8 net** per sale |
| AI cost per learner (estimate) | €0.30–1.00 |
| Target acquisition cost (ads) | < €8 |
| Margin per sale (target) | ~€5–8 after ads; ~€13 on organic/school sales |

Estimated fixed costs: Supabase €0–25/month, map tiles €0–50/month, Apple $99/year, Google $25 one-off, domain ~€15/year.

### 11.3 Revenue projection (gross)
| Scenario | Sales in 12 months | Revenue, 12 months | Cumulative revenue, 24 months |
|---|---|---|---|
| Pessimistic (low adoption) | 50–100 | €1,000–2,000 | €3,000–5,000 |
| **Base** | **150–400** | **€3,000–8,000** | **€15,000–35,000** (incl. 10–20 partner schools) |
| Optimistic (regime takes off) | 800+ | €16,000+ | €50,000+ |

B2B revenue (phase 3): commission per assessment/lesson sold through the app, or €3–5 per active learner paid by the school.

### 11.4 Validate before building everything (run alongside phases 0–1)
1. Ask 5 Porto driving schools how many learners have already notified a tutor to the IMT.
2. Landing page (apps/web) with a waitlist and a €19.99 pre-sale (MB WAY via a payment gateway) + €200–300 of ads aimed at parents.
3. **Continue** if ≥20 pre-sales at < €8 per sale in 4 weeks. **Stop or rethink** if < 5.

---

## 12. Metrics

- Activation: % who finish onboarding and do a 1st session within 7 days (target 50%).
- Retention: sessions per learner per week (target ≥2).
- Conversion to paid (target 8–15%).
- Outcome: % who report passing first time (ask after the exam) — **the main value metric**.
- AI cost per learner, acquisition cost, tutor NPS.

---

## 13. Quality bar (definition of done)

- `tsc` clean, lint clean, tests passing.
- Works on iPhone SE (small screen) and a mid-range Android; 60 fps animations.
- Tested with a locked screen, no signal, low battery, large Dynamic Type, VoiceOver.
- No pt-BR copy; no emojis in the UI; no secrets in the repo.
- Every new screen has loading (skeleton), empty, error and success states.

---

## 14. Build plan (phases for Claude Code)

### Phase 0 — Foundations (week 1)
- Monorepo, Expo + Expo Router + strict TypeScript, ESLint/Prettier/Husky.
- Design system: tokens, fonts, base components (Button, Card, ProgressRing, Chip, BottomSheet, Screen, Text), an internal component catalogue screen.
- Local Supabase (`supabase init`), section 9 migrations, RLS.
- **Acceptance:** the app runs on iOS and Android showing a beautiful dark-theme component catalogue.

### Phase 1 — Free MVP (weeks 2–5)
- Auth + onboarding (4.1), Home (4.2), Plan (4.3) with draft content, Session with background GPS and offline support (4.5), Mock exam (4.6), Readiness (4.7), Profile (4.9).
- Map with 1 example exam centre (4.4).
- Tutor invite by link and basic Tutor Mode.
- **Acceptance:** a real learner and tutor can do a 30-min session and a mock exam, and see progress.

### Phase 2 — Paid product (weeks 6–9)
- Pendura Assistant (4.8) with RAG and tools, voice post-session summary.
- RevenueCat + paywall (4.10).
- 2–3 Porto exam centres with real, validated data.
- Notifications, PDF export, landing page.
- **Acceptance:** purchase works in iOS/Android sandbox; the assistant cites sources and refuses out-of-scope requests; the moving-car lock is tested.

### Phase 3 — Schools (weeks 10–14)
- School web dashboard (4.11), offer codes, lesson/assessment offers.
- **Acceptance:** a pilot school sees its learners and sends an offer the learner accepts in the app.

### Phase 4 — Launch
- Privacy policy, terms, DPIA, instructor content review, App Store/Play Store listing (beautiful pt-PT screenshots), Sentry/PostHog in production.

---

## 15. Open questions

1. Confirm whether the learner needs the common road-safety module before practising with a tutor.
2. ~~Official practical-exam criteria~~ — found, see `docs/imt-exam-reference.md`. Still confirm with an instructor which manoeuvres (M01–M07) apply to category B today.
3. Which Porto exam centres to cover first, and who validates the critical points.
4. A certified instructor partner to validate all content.
5. Schools supportive of the tutor regime for a pilot (ANIECA, the schools' association, opposes it; not every school agrees).
6. Confirm with an accountant: self-employment registration, VAT, simplified regime; and whether the current employment contract allows side work.

---

## Main sources
- Tutor regime: Observador (2026), DECO Proteste (2026), DNotícias (02/10/2026)
- Statistics: AMT, driving schools statistical note (2024); AMT, supervision report (Jan 2025)
- Licence prices: 4gnews (19/06/2026)
- Map licensing: Google Map Tiles API policies (reason for using OpenStreetMap)
