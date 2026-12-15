# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Roll No:** `2601030143`

SkillSwap is a responsive peer-to-peer skill exchange web application where students teach and learn skills using **time credits** instead of money. Every student starts with **10 time credits** and can spend credits to book 1-on-1 sessions or earn credits by teaching peers across Coding, Design, Dance, Singing, Music, Academics, and Languages.

---

## Features

### 1. Skill Marketplace
- **16 Seeded Peer Offers** across 7 categories (`Coding`, `Design`, `Dance`, `Singing`, `Music`, `Academics`, `Languages`) with open slots scheduled across the next 7 days.
- **Quick-Filter Skill Chips** with **Devicon** (`HTML5`, `CSS3`, `JavaScript`, `TypeScript`, `React`, `Figma`, `PostgreSQL`) and **Lucide** icons featuring smooth hover scaling (`group-hover:scale-110`).
- **Combined Search, Filter & Sort:** Search by title, mentor, or skill; filter by Category, Level (`Beginner`, `Intermediate`, `Advanced`), and Duration (`30` or `60` min); sort by Highest Rated, Credit Cost, or Most Open Slots.
- **Smart States & Recommendations:** Displays `"Fully Booked"` when 0 slots remain, blocks booking your own offers (`"Your Offer"`), and surfaces quick suggestions based on previously booked categories.

### 2. Time-Credit Wallet & Ledger
- **Custom Time-Credit Coin Icon (`<CreditCoinIcon />`)** rendered across balances, offer cards, session actions, and ledger entries.
- **Complete Transaction History:** Tracks every `booking`, `refund`, and `earning` event with timestamps, booking codes (`BK-...`), and credit deltas.
- **CSV Export:** Download the active member's full transaction history as a `.csv` file.

### 3. My Sessions (List & Calendar Views)
- **Status Filtering:** Switch between `All`, `Booked`, `Completed`, and `Cancelled`, or toggle between **List** and **Calendar** views.
- **2-Hour Cancellation Refund Policy:** Cancelling at least 2 hours before the session start time refunds 100% of credits; cancelling within 2 hours refunds 50% (rounded down) and reopens the slot for other peers.
- **1-Time Session Ratings:** Rate `Completed` sessions from 1 to 5 stars; ratings immediately update the mentor offer's average score and review count.

### 4. Mentor Desk
- **Publish New Offers:** Create offers with title, category, level, duration (`30` or `60` min), credit cost (`1–5`), optional summary, and multiple future time slots.
- **Session Completion Tracking:** View all bookings on your offers sorted chronologically and mark sessions **Completed** once their scheduled start time has arrived to receive your earned credits.

### 5. No Auth Wall — Demo Member Switcher & Reset Demo
- Switch seamlessly between 6 fictional demo members (`Sofia Morales`, `Aarav Mehta`, `Maya Lin`, `Liam O'Connor`, `Priya Sharma`, and `New User` starting at `10` credits) via the top-bar dropdown.
- Selected member ID and dark/light theme preference persist in `localStorage`.
- **Reset Demo** restores all seeded members, offers, slots, bookings, ledger entries, and ratings in one click.

### 6. Responsive Breakpoint Design
- **Mobile (`< 768px`):** Slim header with `Roll No: 2601030143`, member switcher, `Reset Demo`, bottom tab bar, horizontally swipeable filter chips, single-column cards, and stacked wallet ledger rows.
- **Tablet (`768px – 1023px`):** Single-row navigation bar, 2-column offer/session grids, 2-column Mentor Desk form inputs, and compact ledger table.
- **Desktop (`>= 1024px`):** Full single-row top bar, 1-row filter controls, 3-column Marketplace grid, side-by-side Wallet balance + ledger table, and two-pane Mentor Desk.

---

## Booking Validation Rules

Every booking runs atomically and enforces all 5 safeguards:
1. **Sufficient Credits:** Learner's current balance must cover the offer's credit cost.
2. **Slot Availability:** Slot must be `open` and scheduled strictly in the future.
3. **Active Booking Cap:** Maximum of **3 active (`Booked`) sessions** per learner at a time.
4. **No Schedule Overlap:** Prevents booking a slot whose time range overlaps an existing active booking.
5. **No Self-Booking:** Mentors cannot book their own skill offers.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Icons & Fonts:** `lucide-react`, Devicon (`devicon.min.css`), custom inline `<CreditCoinIcon />` SVG, Bricolage Grotesque, Plus Jakarta Sans, IBM Plex Mono
- **Database & Backend Logic:** Supabase (PostgreSQL, Row Level Security, Views, and `SECURITY DEFINER` RPC functions)
- **Automatic Local Fallback:** Runs seamlessly out of the box using a `localStorage`-backed demo store (`src/lib/localDemoStore.ts`) when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set

---

## Project Structure

```text
├── index.html                   # App entry HTML, Google Fonts & Devicon CDN
├── metadata.json                # Application metadata
├── supabase_schema.sql          # Full Postgres schema, views, RPCs, RLS & seed data
├── .env.example                 # Supabase environment variable template
├── package.json
└── src/
    ├── App.tsx                  # Root layout, hero summary, state & action handlers
    ├── index.css                # Tailwind v4 setup, custom fonts & scrollbar utilities
    ├── main.tsx
    ├── types/
    │   └── skillswap.ts         # TypeScript domain interfaces
    ├── lib/
    │   ├── supabase.ts          # Supabase client initialization
    │   ├── api.ts               # Unified API layer (Supabase RPCs / local fallback)
    │   ├── localDemoStore.ts    # Full localStorage fallback mirroring DB rules
    │   └── format.ts            # Date formatting, refund preview & CSV export
    └── components/
        ├── Navbar.tsx           # Breakpoint-specific header, switcher & mobile bottom nav
        ├── MarketplaceView.tsx  # Quick filters, search/sort bar & offer cards
        ├── BookingModal.tsx     # Slot picker, validation errors & booking receipt
        ├── WalletView.tsx       # Balance summary, ledger table/cards & CSV export
        ├── SessionsView.tsx     # List/Calendar views, cancellations & star ratings
        ├── MentorDeskView.tsx   # Offer creation form & session completion desk
        ├── SkillIconMapper.tsx  # Centralized Devicon & Lucide skill icon mapping
        ├── CreditCoinIcon.tsx   # Custom Time-Credit Coin SVG icon
        ├── SetupNotice.tsx      # Supabase schema/connection helper notice
        └── ToastStack.tsx       # Action feedback notifications
```

---

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
```

### 2. (Optional) Connect Supabase

> **Note:** If you skip this step, SkillSwap automatically runs using the built-in `localStorage` demo engine with all booking, refund, completion, and rating rules active.

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**, paste the contents of `supabase_schema.sql`, and run it.
   - Creates tables (`members`, `offers`, `slots`, `bookings`, `ledger_entries`, `ratings`), partial unique active-booking index, derived views (`member_balances`), RLS `SELECT` policies, and transactional `SECURITY DEFINER` RPCs (`book_slot`, `cancel_booking`, `complete_booking`, `rate_booking`, `create_offer`, `reset_demo`).
3. Create a `.env` file in the project root (based on `.env.example`):

```env
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

### 3. Run Locally

```bash
npm run dev
```

The app runs at `http://localhost:3000`.

### 4. Type-Check & Build for Production

```bash
npm run lint
npm run build
```

---

## Deployment (Vercel / Netlify)

- **Vercel:** Import the GitHub repository, select **Vite** as the framework preset, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Environment Variables**, and deploy (`npm run build`, output directory `dist`).
- **Netlify:** Connect the repository, set Build Command to `npm run build` and Publish Directory to `dist`, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and deploy.
