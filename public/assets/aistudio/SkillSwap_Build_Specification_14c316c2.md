# SkillSwap: Build Specification

Roll/Student ID: 2601030143

## 1. Product Concept & Core Mechanics

**What it is:** A responsive web app, **SkillSwap**, that works as a peer skill exchange and time-credit platform. Students teach what they know and learn what they need, paying each other in **time credits instead of money**. Teaching for an hour earns the right to learn for an hour.

**Problem it solves:** Paid tutoring is expensive and informal help depends on who you know. A peer exchange only works if credits are tracked correctly, bookings never clash, and cancellations are fair to both sides.

**Core mechanics**

- Members list skills they can teach (offers) and book sessions on each other's offers.
- Learners spend credits when booking. Mentors earn credits only when a session is completed.
- Every new member starts with **10 credits**.
- Every credit movement appears in a ledger. Credits are never created or lost.

**Access model**

- **No login or sign-in.** The app is public.
- A **demo member switcher** (e.g. a dropdown) lets the user act as any of several pre-made members. This makes it possible to test both the learner side and the mentor side. The wallet, sessions and Mentor Desk all belong to the currently selected member.
- Sample data only: fictional members and offers, no real personal data.

**Landing page requirement**

- Roll/Student ID **2601030143** must be clearly displayed on the landing page.

## 2. Core Modules & Functional Requirements

### A. Skill Marketplace

- Show **at least 12 skill offers**. Each offer shows:
  - title
  - mentor name
  - category
  - level (Beginner / Intermediate / Advanced)
  - duration (30 or 60 minutes)
  - credit cost
  - average rating
  - number of open slots
- **Search** by title or mentor name.
- **Filters** for category and level.
- **Sorting** by credit cost or rating.
- Search, both filters and sorting must work **together**.
- Offers with no open slots display **"Fully Booked"** and cannot be booked.
- A member cannot book their own offer.

### B. Credit Wallet & Ledger

- Shows the **current balance**.
- Shows a **ledger of every transaction** with date, amount and the related session. Transaction types are booking, refund and earning.
- The balance must always equal the starting credits plus the sum of the ledger entries.

### C. Session Booking

- Each offer has several **time slots over the next 7 days**. Each slot takes **one learner only**.
- Booking **deducts credits immediately** and records a ledger entry.
- A booking must be blocked, with a clear message, if any of these is true:
  1. the learner has insufficient credits
  2. the slot is already taken, or is in the past
  3. the learner already has 3 active bookings
  4. the learner already has another session overlapping the same time
  5. the learner is trying to book their own offer
- On success, show a **confirmation with a unique booking ID**.

### D. My Sessions

- Lists the learner's sessions with **booking ID, skill, mentor, time, credits and status**.
- Status flow: **Booked → Completed** or **Booked → Cancelled**.
- **Cancellation** is allowed only while the status is Booked, and follows the 2-hour refund rule (section 3). Cancelling frees the slot and records a refund in the ledger.
- **Rating:** after a session is Completed, the learner can leave **one rating from 1 to 5**. The offer's average rating updates.

### E. Mentor Desk

- A mentor can **create an offer** with title, category, level, duration, credit cost and **at least one time slot**. Empty or invalid entries are rejected.
- A mentor sees **bookings made on their offers, sorted by start time**.
- A mentor can mark a **Booked** session as **Completed only after its start time**. On completion, credits are added to the mentor's wallet with a ledger entry.
- A mentor **cannot** mark a Cancelled session as Completed.

## 3. Business Rules, Math & Edge Cases

| Rule | Detail |
| --- | --- |
| Starting credits | 10 per new member |
| Credit cost per session | Between 1 and 5 credits |
| Duration options | 30 or 60 minutes |
| Level options | Beginner, Intermediate, Advanced |
| Slot window | Several slots per offer over the **next 7 days** |
| Slot capacity | One learner per slot |
| Active booking cap | Maximum **3 active (Booked)** bookings per learner at any time |
| Rating scale | Integer 1 to 5, **one rating per completed session** |

**Balance reconciliation formula**

`balance = 10 (starting credits) + Σ(ledger entries)`

Booking entries are negative; refund and earning entries are positive. This must hold after every booking, cancellation and completion, for every member.

**Booking blocks:** the five listed in section 2C. Each needs its own clear error message.

**Cancellation and refund (2-hour rule, based on session start time)**

- Cancelled **at least 2 hours before start**: **full refund**.
- Cancelled **less than 2 hours before start**: **50% refund, rounded down** (floor). For example, a 3-credit session refunds 1 credit.
- Only sessions with status **Booked** can be cancelled. Completed (and already Cancelled) sessions cannot.
- Cancelling **frees the slot** so it becomes bookable again, and writes a refund ledger entry.

**Completion rules**

- Only the mentor of the offer can complete a session.
- Only allowed when status is Booked **and** the current time is **after the session start time**.
- Cancelled sessions cannot be completed.
- **Credits move to the mentor only on completion**, not at booking time. Booking deducts from the learner only. Completion adds the session's credit cost to the mentor, with a ledger entry.

**Rating rules**

- Only on Completed sessions, and only once per session. A second attempt is blocked.
- The offer's average rating is recomputed after each new rating.

**Time:** use the **real current time** for all past/future checks, the overlap check and the 2-hour refund check.

**Global rules**

- **Credit integrity:** credits are never created or lost, and every change appears in the ledger.
- **Persistence:** all data (balances, bookings, ratings, offers) survives a page refresh.
- **Validation:** every invalid action is rejected with a clear message.
- **Consistency:** state must be consistent across all views when switching members.

## 4. Navigation, UX & Optional Enhancements

**Views / navigation:** simple navigation between **Marketplace, Wallet, My Sessions and Mentor Desk**, plus a clear **demo member switcher**.

**Application flow**

1. Pick a demo member.
2. Browse the marketplace (search, filter, sort) and choose an offer with open slots.
3. Pick a slot. If all checks pass, credits are deducted, a booking ID is shown and a ledger entry is recorded. Otherwise a clear message explains why.
4. View the session in My Sessions. Cancel while Booked, with the 2-hour refund rule applied.
5. The mentor (switch member) opens the Mentor Desk, sees the booking, and marks it Completed after its start time. Credits go to the mentor's wallet.
6. The learner rates the completed session once, and the offer's average rating updates.

**Design expectations**

- Clean, consistent interface that works on mobile and desktop.
- Clear success and error messages, and helpful empty states.
- Readable text, good contrast and labelled form fields.
- Public deployment that opens with no sign-in (Vercel, Netlify, GitHub Pages or similar).

**Should-have**

- Correct handling of every invalid action, not just the happy path.
- Consistent state across all views when switching between members.
- A **Reset Demo** control that restores the starting data.

**Optional enhancements**

- Recommendations based on categories the member has booked before.
- Calendar view of upcoming sessions.
- CSV export of the ledger.
- Leaderboard of top mentors by completed sessions.
- Dark mode.

**Tech guidance from the PDF:** any stack is allowed, with plain HTML/CSS/JS or React suggested. The PDF's hint is to keep booking, cancellation and completion rules **in one place** so the wallet and ledger can never disagree. Here that place is the database layer (section 5).

## 5. Recommended Supabase & App Architecture

### Frontend

React (Vite) or Next.js, deployed on Vercel or Netlify. Use `@supabase/supabase-js` with the public anon key. There is no auth, so the "current member" is just a selected ID kept in `localStorage` or app state. Show **Roll ID 2601030143** in the landing header/hero.

### Tables

**`members`**

- `id` (uuid, PK), `name`, `avatar_color` or `avatar_url` (optional), `created_at`
- Seeded with about 5 to 6 fictional members, each with `credits_start = 10`.

**`offers`**

- `id` (PK), `mentor_id` (FK → members), `title`, `category`, `level` (check: Beginner/Intermediate/Advanced), `duration_minutes` (check: 30 or 60), `credit_cost` (check: between 1 and 5), `created_at`
- Average rating and rating count can be derived from `ratings` (view) or cached as `rating_avg` and `rating_count`.
- Seed at least 12 offers.

**`slots`**

- `id` (PK), `offer_id` (FK), `starts_at` (timestamptz), `ends_at` (derived from duration or stored), `status` (`open` / `booked`), `booked_by` (nullable FK → members)
- Unique constraint on `(offer_id, starts_at)`.
- Seed slots across the next 7 days, relative to seed or reset time.

**`bookings`**

- `id` (PK), `booking_code` (unique, human-friendly, e.g. `BK-XXXXXX`), `slot_id` (FK), `offer_id` (FK), `learner_id` (FK), `mentor_id` (FK), `credits` (snapshot of the cost), `status` (`Booked` / `Completed` / `Cancelled`), `created_at`, `cancelled_at`, `completed_at`
- **Partial unique index** on `slot_id` where `status = 'Booked'` (one active learner per slot).

**`ledger_entries`**

- `id` (PK), `member_id` (FK), `booking_id` (FK, nullable), `type` (`booking` / `refund` / `earning`, optionally `initial`), `amount` (signed int: negative for booking, positive for refund and earning), `description`, `created_at`
- Append-only. No updates or deletes from the client.

**`ratings`**

- `id` (PK), `booking_id` (FK, **unique**, which enforces one rating per session), `offer_id`, `learner_id`, `score` (check 1 to 5), `created_at`

**Derived view `member_balances`:** `10 + coalesce(sum(amount), 0)` grouped by member. Never store a balance column that could drift from the ledger.

### Relational flow

`members` → create `offers` → each has many `slots` → a booking claims a slot → `bookings` link learner, mentor, offer and slot → each money movement writes a `ledger_entries` row → completed bookings can get one `ratings` row → rating updates the offer's average.

### Keeping credit, slot and session state consistent

Do all business logic in **Postgres functions (RPC)** called from the client. Each runs in a single transaction, so partial updates are impossible and the ledger cannot disagree with balances.

- **`book_slot(slot_id, learner_id)`**: Locks the slot row (`FOR UPDATE`) and validates in order: slot exists and is open and in the future; learner is not the offer's mentor; balance ≥ cost; active bookings < 3; no overlap with the learner's other Booked sessions (compare `starts_at` and `ends_at` ranges). On success it marks the slot booked, inserts the booking with a unique code, and inserts a negative ledger entry. Returns the booking ID, or a clear error code and message for each block.
- **`cancel_booking(booking_id, learner_id)`**: Requires status Booked and the caller to be the learner. If `starts_at − now() ≥ 2 hours`, refund = cost. Otherwise refund = `floor(cost * 0.5)`. Sets status to Cancelled, reopens the slot (`status = 'open'`, `booked_by = null`), and inserts a positive refund ledger entry.
- **`complete_booking(booking_id, mentor_id)`**: Requires status Booked, caller is the offer's mentor, and `now() ≥ starts_at`. Sets Completed and inserts a positive earning ledger entry for the mentor.
- **`rate_booking(booking_id, learner_id, score)`**: Requires status Completed, caller is the learner, score 1 to 5, and no existing rating (the unique constraint is the backstop). Inserts the rating and refreshes the offer's average.
- **`create_offer(...)`**: Validates a non-empty title, category, level, duration of 30 or 60, cost 1 to 5, and **at least one future slot**. Inserts the offer and its slots atomically.
- **`reset_demo()`**: Truncates transactional tables and reseeds members, offers and slots with fresh times in the next 7 days. Backs the Reset Demo button.

### Additional safeguards

- Use **`now()` server-side** inside the functions for all time checks, which gives one authoritative clock.
- Add **CHECK constraints** on cost, duration, level and score, and the partial unique index on active bookings per slot, as a second line of defense.
- Because there is no login, RLS cannot identify the user. Options are to allow anon `SELECT` on tables and views, and restrict writes to the RPC functions only (`SECURITY DEFINER`) with direct table `INSERT/UPDATE/DELETE` revoked for anon. The anon key is public, so this keeps invalid writes off the tables.
- After every action, re-fetch balance, ledger, sessions and offers so all views stay in sync, including after switching members.
- Persistence comes from Supabase. Only the "currently selected member" ID needs to live in `localStorage`.

### Suggested optional-feature support

- **Recommendations:** query categories from the member's past bookings and surface open offers in those categories.
- **Leaderboard:** `count(*)` of Completed bookings grouped by mentor.
- **CSV export:** serialize the member's `ledger_entries` client-side.
- **Calendar:** group the member's Booked sessions by day.
