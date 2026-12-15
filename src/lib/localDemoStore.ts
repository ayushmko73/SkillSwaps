import type {
  BookSlotResult,
  Booking,
  CancelBookingResult,
  CompleteBookingResult,
  CreateOfferInput,
  LedgerEntry,
  Member,
  MemberBalance,
  MentorLeaderboardRow,
  Offer,
  RateBookingResult,
  Slot,
} from '../types/skillswap';
import type { WorkspacePayload } from './api';

const LOCAL_DB_KEY = 'skillswap_local_demo_db_v2';

interface RawLocalDb {
  seq: number;
  members: Member[];
  offers: Array<Omit<Offer, 'mentor' | 'slots' | 'open_slots_count'>>;
  slots: Slot[];
  bookings: Array<Omit<Booking, 'offer' | 'slot' | 'learner' | 'mentor' | 'rating'>>;
  ledgerEntries: Array<Omit<LedgerEntry, 'booking'>>;
  ratings: Array<{
    id: string;
    booking_id: string;
    offer_id: string;
    learner_id: string;
    score: number;
    created_at: string;
  }>;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function offsetIso(minutesOffset: number): string {
  return new Date(Date.now() + minutesOffset * 60 * 1000).toISOString();
}

function createInitialDb(): RawLocalDb {
  const mSofia = '11111111-1111-4111-8111-111111111104';
  const mAarav = '11111111-1111-4111-8111-111111111101';
  const mMaya = '11111111-1111-4111-8111-111111111102';
  const mLiam = '11111111-1111-4111-8111-111111111103';
  const mPriya = '11111111-1111-4111-8111-111111111105';
  const mNew = '11111111-1111-4111-8111-111111111107';

  const nowIso = new Date().toISOString();

  const members: Member[] = [
    {
      id: mSofia,
      name: 'Sofia Morales',
      bio: 'Contemporary dancer & Spanish mentor',
      avatar_color: '#E11D48',
      credits_start: 10,
      created_at: nowIso,
    },
    {
      id: mAarav,
      name: 'Aarav Mehta',
      bio: 'Full-stack TypeScript, React & CSS architect',
      avatar_color: '#2563EB',
      credits_start: 10,
      created_at: nowIso,
    },
    {
      id: mMaya,
      name: 'Maya Lin',
      bio: 'Product designer specializing in Figma systems',
      avatar_color: '#0D9488',
      credits_start: 10,
      created_at: nowIso,
    },
    {
      id: mLiam,
      name: "Liam O'Connor",
      bio: 'Acoustic guitarist & songwriting tutor',
      avatar_color: '#D97706',
      credits_start: 10,
      created_at: nowIso,
    },
    {
      id: mPriya,
      name: 'Priya Sharma',
      bio: 'Vocalist & applied math/data tutor',
      avatar_color: '#7C3AED',
      credits_start: 10,
      created_at: nowIso,
    },
    {
      id: mNew,
      name: 'New User',
      bio: 'Fresh peer member starting with 10 credits',
      avatar_color: '#475569',
      credits_start: 10,
      created_at: nowIso,
    },
  ];

  const oHtml = '22222222-2222-4222-8222-222222222201';
  const oJs = '22222222-2222-4222-8222-222222222202';
  const oReact = '22222222-2222-4222-8222-222222222203';
  const oTs = '22222222-2222-4222-8222-222222222204';
  const oFigma = '22222222-2222-4222-8222-222222222205';
  const oUi = '22222222-2222-4222-8222-222222222206';
  const oDance = '22222222-2222-4222-8222-222222222207';
  const oHiphop = '22222222-2222-4222-8222-222222222208';
  const oVocal = '22222222-2222-4222-8222-222222222209';
  const oHarmony = '22222222-2222-4222-8222-222222222210';
  const oGuitar = '22222222-2222-4222-8222-222222222211';
  const oTheory = '22222222-2222-4222-8222-222222222212';
  const oLinalg = '22222222-2222-4222-8222-222222222213';
  const oSql = '22222222-2222-4222-8222-222222222214';
  const oSpanish = '22222222-2222-4222-8222-222222222215';
  const oWriting = '22222222-2222-4222-8222-222222222216';

  const offers: RawLocalDb['offers'] = [
    {
      id: oHtml,
      mentor_id: mAarav,
      title: 'HTML5 & CSS3 Responsive Layouts',
      description: 'Semantic HTML5, modern Flexbox, CSS Grid, and responsive breakpoints.',
      category: 'Coding',
      level: 'Beginner',
      duration_minutes: 60,
      credit_cost: 2,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oJs,
      mentor_id: mAarav,
      title: 'Modern JavaScript & Async Patterns',
      description: 'Closures, promises, async/await, and clean DOM architecture.',
      category: 'Coding',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oReact,
      mentor_id: mAarav,
      title: 'React Hooks & State Patterns',
      description: 'Master custom hooks, memoization, and clean state boundaries.',
      category: 'Coding',
      level: 'Advanced',
      duration_minutes: 60,
      credit_cost: 4,
      rating_avg: 5,
      rating_count: 1,
      created_at: nowIso,
    },
    {
      id: oTs,
      mentor_id: mAarav,
      title: 'TypeScript Generics Workshop',
      description: 'Practical type narrowing, utility types, and inference.',
      category: 'Coding',
      level: 'Advanced',
      duration_minutes: 60,
      credit_cost: 4,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oFigma,
      mentor_id: mMaya,
      title: 'Figma Auto-Layout & UI Systems',
      description: 'Build responsive component libraries with variables and tokens.',
      category: 'Design',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oUi,
      mentor_id: mMaya,
      title: 'UI Critique & Portfolio Polish',
      description: 'Live 30-minute visual hierarchy and typography review.',
      category: 'Design',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 2,
      rating_avg: 4,
      rating_count: 1,
      created_at: nowIso,
    },
    {
      id: oDance,
      mentor_id: mSofia,
      title: 'Contemporary Dance & Choreography',
      description: 'Floor work, musicality, and expressive movement phrases.',
      category: 'Dance',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oHiphop,
      mentor_id: mSofia,
      title: 'Hip-Hop Groove & Footwork',
      description: 'Foundational grooves, isolations, and rhythm drills.',
      category: 'Dance',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 2,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oVocal,
      mentor_id: mPriya,
      title: 'Vocal Training & Singing Basics',
      description: 'Pitch accuracy, warm-ups, and confident vocal projection.',
      category: 'Singing',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 2,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oHarmony,
      mentor_id: mPriya,
      title: 'Harmonization & Breath Control',
      description: 'Diaphragmatic support and multi-part vocal harmonies.',
      category: 'Singing',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oGuitar,
      mentor_id: mLiam,
      title: 'Acoustic Guitar Fingerpicking',
      description: 'Learn Travis picking and clean chord transitions.',
      category: 'Music',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 2,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oTheory,
      mentor_id: mLiam,
      title: 'Chord Progressions & Songwriting',
      description: 'Modal interchange, melody writing, and voice leading.',
      category: 'Music',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oLinalg,
      mentor_id: mPriya,
      title: 'Linear Algebra for Machine Learning',
      description: 'Intuition behind eigenvalues, projections, and SVD.',
      category: 'Academics',
      level: 'Advanced',
      duration_minutes: 60,
      credit_cost: 5,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oSql,
      mentor_id: mPriya,
      title: 'SQL Window Functions & Data Modeling',
      description: 'Solve analytics problems using OVER, PARTITION BY, and CTEs.',
      category: 'Academics',
      level: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oSpanish,
      mentor_id: mSofia,
      title: 'Conversational Spanish Practice',
      description: 'Real-world dialogue practice with gentle grammar feedback.',
      category: 'Languages',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 2,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
    {
      id: oWriting,
      mentor_id: mMaya,
      title: 'Technical & Academic Writing Clinic',
      description: 'Sharpen thesis clarity, structure, and concise prose.',
      category: 'Academics',
      level: 'Beginner',
      duration_minutes: 30,
      credit_cost: 1,
      rating_avg: 0,
      rating_count: 0,
      created_at: nowIso,
    },
  ];

  const makeSlot = (
    offerId: string,
    startMins: number,
    durationMins: number,
    status: 'open' | 'booked' = 'open',
    bookedBy: string | null = null,
    fixedId?: string,
  ): Slot => ({
    id: fixedId ?? makeUuid(),
    offer_id: offerId,
    starts_at: offsetIso(startMins),
    ends_at: offsetIso(startMins + durationMins),
    status,
    booked_by: bookedBy,
  });

  const sSofiaHtml = '44444444-4444-4444-8444-444444444401';
  const sAaravFigma = '44444444-4444-4444-8444-444444444402';
  const sAaravVocal = '44444444-4444-4444-8444-444444444403';
  const sMayaGuitar = '44444444-4444-4444-8444-444444444404';
  const sLiamFigma = '44444444-4444-4444-8444-444444444405';
  const sLiamReact = '44444444-4444-4444-8444-444444444406';
  const sMayaVocal = '44444444-4444-4444-8444-444444444407';
  const sAaravSpanish = '44444444-4444-4444-8444-444444444408';
  const sLiamUi = '44444444-4444-4444-8444-444444444409';

  const d = 24 * 60;
  const slots: Slot[] = [
    // Open slots across next 7 days
    makeSlot(oHtml, 1 * d + 120, 60),
    makeSlot(oHtml, 3 * d + 240, 60),
    makeSlot(oHtml, 5 * d + 120, 60),
    makeSlot(oJs, 1 * d + 300, 60),
    makeSlot(oJs, 4 * d + 60, 60),
    makeSlot(oReact, 2 * d + 120, 60),
    makeSlot(oReact, 5 * d + 240, 60),
    makeSlot(oTs, 2 * d + 300, 60),
    makeSlot(oTs, 6 * d + 120, 60),
    makeSlot(oUi, 360, 30),
    makeSlot(oUi, 3 * d + 120, 30),
    makeSlot(oDance, 1 * d + 240, 60),
    makeSlot(oDance, 4 * d + 240, 60),
    makeSlot(oHiphop, 480, 30),
    makeSlot(oHiphop, 2 * d + 240, 30),
    makeSlot(oVocal, 1 * d + 60, 30),
    makeSlot(oVocal, 3 * d + 300, 30),
    makeSlot(oVocal, 5 * d + 180, 30),
    makeSlot(oHarmony, 2 * d + 360, 60),
    makeSlot(oHarmony, 6 * d + 60, 60),
    makeSlot(oGuitar, 1 * d + 360, 30),
    makeSlot(oGuitar, 3 * d + 180, 30),
    makeSlot(oGuitar, 5 * d + 60, 30),
    makeSlot(oTheory, 2 * d + 180, 60),
    makeSlot(oTheory, 4 * d + 360, 60),
    makeSlot(oLinalg, 2 * d + 420, 60),
    makeSlot(oLinalg, 6 * d + 240, 60),
    makeSlot(oSql, 1 * d + 420, 60),
    makeSlot(oSql, 4 * d + 120, 60),
    makeSlot(oSpanish, 1 * d + 180, 30),
    makeSlot(oSpanish, 3 * d + 360, 30),
    makeSlot(oWriting, 300, 30),
    makeSlot(oWriting, 2 * d + 60, 30),

    // Booked slots (including Figma Fully Booked)
    makeSlot(oHtml, 180, 60, 'booked', mSofia, sSofiaHtml),
    makeSlot(oFigma, -45, 60, 'booked', mAarav, sAaravFigma),
    makeSlot(oVocal, 45, 30, 'booked', mAarav, sAaravVocal),
    makeSlot(oGuitar, 2 * d, 30, 'booked', mMaya, sMayaGuitar),
    makeSlot(oFigma, 3 * d, 60, 'booked', mLiam, sLiamFigma),
    makeSlot(oReact, -3 * d, 60, 'booked', mLiam, sLiamReact),
    makeSlot(oVocal, -1 * d, 30, 'booked', mMaya, sMayaVocal),
    makeSlot(oSpanish, -2 * d, 30, 'booked', mAarav, sAaravSpanish),
    makeSlot(oUi, -4 * d, 30, 'booked', mLiam, sLiamUi),
  ];

  const b1 = '33333333-3333-4333-8333-333333333301';
  const b2 = '33333333-3333-4333-8333-333333333302';
  const b3 = '33333333-3333-4333-8333-333333333303';
  const b4 = '33333333-3333-4333-8333-333333333304';
  const b5 = '33333333-3333-4333-8333-333333333305';
  const b6 = '33333333-3333-4333-8333-333333333306';
  const b7 = '33333333-3333-4333-8333-333333333307';
  const b8 = '33333333-3333-4333-8333-333333333308';
  const b9 = '33333333-3333-4333-8333-333333333309';

  const bookings: RawLocalDb['bookings'] = [
    { id: b1, booking_code: 'BK-1001H2', slot_id: sSofiaHtml, offer_id: oHtml, learner_id: mSofia, mentor_id: mAarav, credits: 2, status: 'Booked', created_at: offsetIso(-240), cancelled_at: null, completed_at: null },
    { id: b2, booking_code: 'BK-1002F1', slot_id: sAaravFigma, offer_id: oFigma, learner_id: mAarav, mentor_id: mMaya, credits: 3, status: 'Booked', created_at: offsetIso(-360), cancelled_at: null, completed_at: null },
    { id: b3, booking_code: 'BK-1003V1', slot_id: sAaravVocal, offer_id: oVocal, learner_id: mAarav, mentor_id: mPriya, credits: 2, status: 'Booked', created_at: offsetIso(-120), cancelled_at: null, completed_at: null },
    { id: b4, booking_code: 'BK-1004G1', slot_id: sMayaGuitar, offer_id: oGuitar, learner_id: mMaya, mentor_id: mLiam, credits: 2, status: 'Booked', created_at: offsetIso(-180), cancelled_at: null, completed_at: null },
    { id: b5, booking_code: 'BK-1005F2', slot_id: sLiamFigma, offer_id: oFigma, learner_id: mLiam, mentor_id: mMaya, credits: 3, status: 'Booked', created_at: offsetIso(-300), cancelled_at: null, completed_at: null },
    { id: b6, booking_code: 'BK-1006R1', slot_id: sLiamReact, offer_id: oReact, learner_id: mLiam, mentor_id: mAarav, credits: 4, status: 'Completed', created_at: offsetIso(-4 * d), cancelled_at: null, completed_at: offsetIso(-3 * d + 60) },
    { id: b7, booking_code: 'BK-1007V2', slot_id: sMayaVocal, offer_id: oVocal, learner_id: mMaya, mentor_id: mPriya, credits: 2, status: 'Completed', created_at: offsetIso(-2 * d), cancelled_at: null, completed_at: offsetIso(-1 * d + 60) },
    { id: b8, booking_code: 'BK-1008S1', slot_id: sAaravSpanish, offer_id: oSpanish, learner_id: mAarav, mentor_id: mSofia, credits: 2, status: 'Completed', created_at: offsetIso(-3 * d), cancelled_at: null, completed_at: offsetIso(-2 * d + 60) },
    { id: b9, booking_code: 'BK-1009U1', slot_id: sLiamUi, offer_id: oUi, learner_id: mLiam, mentor_id: mMaya, credits: 2, status: 'Completed', created_at: offsetIso(-5 * d), cancelled_at: null, completed_at: offsetIso(-4 * d + 60) },
  ];

  const ledgerEntries: RawLocalDb['ledgerEntries'] = [
    { id: makeUuid(), member_id: mSofia, booking_id: b1, type: 'booking', amount: -2, description: 'Booked "HTML5 & CSS3 Responsive Layouts" (BK-1001H2)', created_at: offsetIso(-240) },
    { id: makeUuid(), member_id: mAarav, booking_id: b2, type: 'booking', amount: -3, description: 'Booked "Figma Auto-Layout & UI Systems" (BK-1002F1)', created_at: offsetIso(-360) },
    { id: makeUuid(), member_id: mAarav, booking_id: b3, type: 'booking', amount: -2, description: 'Booked "Vocal Training & Singing Basics" (BK-1003V1)', created_at: offsetIso(-120) },
    { id: makeUuid(), member_id: mMaya, booking_id: b4, type: 'booking', amount: -2, description: 'Booked "Acoustic Guitar Fingerpicking" (BK-1004G1)', created_at: offsetIso(-180) },
    { id: makeUuid(), member_id: mLiam, booking_id: b5, type: 'booking', amount: -3, description: 'Booked "Figma Auto-Layout & UI Systems" (BK-1005F2)', created_at: offsetIso(-300) },
    { id: makeUuid(), member_id: mLiam, booking_id: b6, type: 'booking', amount: -4, description: 'Booked "React Hooks & State Patterns" (BK-1006R1)', created_at: offsetIso(-4 * d) },
    { id: makeUuid(), member_id: mAarav, booking_id: b6, type: 'earning', amount: 4, description: 'Earned from teaching "React Hooks & State Patterns" (BK-1006R1)', created_at: offsetIso(-3 * d + 60) },
    { id: makeUuid(), member_id: mMaya, booking_id: b7, type: 'booking', amount: -2, description: 'Booked "Vocal Training & Singing Basics" (BK-1007V2)', created_at: offsetIso(-2 * d) },
    { id: makeUuid(), member_id: mPriya, booking_id: b7, type: 'earning', amount: 2, description: 'Earned from teaching "Vocal Training & Singing Basics" (BK-1007V2)', created_at: offsetIso(-1 * d + 60) },
    { id: makeUuid(), member_id: mAarav, booking_id: b8, type: 'booking', amount: -2, description: 'Booked "Conversational Spanish Practice" (BK-1008S1)', created_at: offsetIso(-3 * d) },
    { id: makeUuid(), member_id: mSofia, booking_id: b8, type: 'earning', amount: 2, description: 'Earned from teaching "Conversational Spanish Practice" (BK-1008S1)', created_at: offsetIso(-2 * d + 60) },
    { id: makeUuid(), member_id: mLiam, booking_id: b9, type: 'booking', amount: -2, description: 'Booked "UI Critique & Portfolio Polish" (BK-1009U1)', created_at: offsetIso(-5 * d) },
    { id: makeUuid(), member_id: mMaya, booking_id: b9, type: 'earning', amount: 2, description: 'Earned from teaching "UI Critique & Portfolio Polish" (BK-1009U1)', created_at: offsetIso(-4 * d + 60) },
  ];

  const ratings: RawLocalDb['ratings'] = [
    { id: makeUuid(), booking_id: b6, offer_id: oReact, learner_id: mLiam, score: 5, created_at: offsetIso(-3 * d + 120) },
    { id: makeUuid(), booking_id: b9, offer_id: oUi, learner_id: mLiam, score: 4, created_at: offsetIso(-4 * d + 120) },
  ];

  return {
    seq: 1020,
    members,
    offers,
    slots,
    bookings,
    ledgerEntries,
    ratings,
  };
}

function readDb(): RawLocalDb {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      return JSON.parse(raw) as RawLocalDb;
    }
  } catch {
    // Fall back to fresh seed
  }
  const initial = createInitialDb();
  writeDb(initial);
  return initial;
}

function writeDb(db: RawLocalDb): void {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues
  }
}

function getMemberBalance(db: RawLocalDb, memberId: string): number {
  const member = db.members.find((m) => m.id === memberId);
  const start = member?.credits_start ?? 10;
  const sum = db.ledgerEntries
    .filter((l) => l.member_id === memberId)
    .reduce((acc, l) => acc + l.amount, 0);
  return start + sum;
}

export function localFetchWorkspaceData(): WorkspacePayload {
  const db = readDb();
  const memberById = new Map(db.members.map((m) => [m.id, m]));
  const slotById = new Map(db.slots.map((s) => [s.id, s]));
  const nowMs = Date.now();

  const slotsByOffer = new Map<string, Slot[]>();
  for (const s of db.slots) {
    const arr = slotsByOffer.get(s.offer_id) ?? [];
    arr.push(s);
    slotsByOffer.set(s.offer_id, arr);
  }

  const offers: Offer[] = [...db.offers]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((o) => {
      const offerSlots = (slotsByOffer.get(o.id) ?? []).sort(
        (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
      );
      const openFutureCount = offerSlots.filter(
        (s) => s.status === 'open' && new Date(s.starts_at).getTime() > nowMs,
      ).length;
      return {
        ...o,
        mentor: memberById.get(o.mentor_id),
        slots: offerSlots,
        open_slots_count: openFutureCount,
      };
    });

  const offerById = new Map(offers.map((o) => [o.id, o]));
  const ratingByBookingId = new Map(db.ratings.map((r) => [r.booking_id, r]));

  const bookings: Booking[] = [...db.bookings]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((b) => {
      const offer = offerById.get(b.offer_id);
      const slot = slotById.get(b.slot_id);
      const rating = ratingByBookingId.get(b.id);
      return {
        ...b,
        offer: offer
          ? {
              id: offer.id,
              title: offer.title,
              category: offer.category,
              level: offer.level,
              duration_minutes: offer.duration_minutes,
            }
          : undefined,
        slot: slot
          ? {
              id: slot.id,
              starts_at: slot.starts_at,
              ends_at: slot.ends_at,
            }
          : undefined,
        learner: memberById.get(b.learner_id),
        mentor: memberById.get(b.mentor_id),
        rating: rating
          ? {
              id: rating.id,
              score: rating.score,
              created_at: rating.created_at,
            }
          : null,
      };
    });

  const bookingById = new Map(bookings.map((b) => [b.id, b]));
  const ledgerEntries: LedgerEntry[] = [...db.ledgerEntries]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((l) => {
      const linked = l.booking_id ? bookingById.get(l.booking_id) : undefined;
      return {
        ...l,
        booking: linked
          ? {
              booking_code: linked.booking_code,
              offer: linked.offer ? { title: linked.offer.title } : null,
            }
          : null,
      };
    });

  const balances: MemberBalance[] = db.members.map((m) => {
    const ledgerSum = db.ledgerEntries
      .filter((l) => l.member_id === m.id)
      .reduce((acc, l) => acc + l.amount, 0);
    return {
      member_id: m.id,
      name: m.name,
      credits_start: m.credits_start,
      ledger_sum: ledgerSum,
      balance: m.credits_start + ledgerSum,
    };
  });

  const leaderboard: MentorLeaderboardRow[] = db.members
    .map((m) => {
      const completed = bookings.filter(
        (b) => b.mentor_id === m.id && b.status === 'Completed',
      );
      const earned = completed.reduce((acc, b) => acc + b.credits, 0);
      const rated = completed
        .map((b) => b.rating?.score)
        .filter((s): s is number => typeof s === 'number');
      const avg =
        rated.length > 0
          ? Number((rated.reduce((a, s) => a + s, 0) / rated.length).toFixed(2))
          : 0;
      return {
        mentor_id: m.id,
        name: m.name,
        avatar_color: m.avatar_color,
        completed_sessions: completed.length,
        credits_earned: earned,
        avg_rating: avg,
      };
    })
    .sort(
      (a, b) =>
        b.completed_sessions - a.completed_sessions ||
        b.credits_earned - a.credits_earned ||
        b.avg_rating - a.avg_rating ||
        a.name.localeCompare(b.name),
    );

  return {
    members: [...db.members].sort((a, b) => a.name.localeCompare(b.name)),
    balances,
    offers,
    bookings,
    ledgerEntries,
    leaderboard,
  };
}

export function localBookSlot(slotId: string, learnerId: string): BookSlotResult {
  const db = readDb();
  const slot = db.slots.find((s) => s.id === slotId);
  if (!slot) throw new Error('Selected time slot was not found.');

  const offer = db.offers.find((o) => o.id === slot.offer_id);
  if (!offer) throw new Error('Skill offer not found.');

  const learner = db.members.find((m) => m.id === learnerId);
  if (!learner) throw new Error('Selected member profile was not found.');

  if (offer.mentor_id === learnerId) {
    throw new Error('You cannot book your own skill offer.');
  }

  const hasActiveBooking = db.bookings.some(
    (b) => b.slot_id === slotId && b.status === 'Booked',
  );
  if (slot.status !== 'open' || hasActiveBooking) {
    throw new Error('This slot is already taken. Please pick another open time slot.');
  }

  const nowMs = Date.now();
  const startMs = new Date(slot.starts_at).getTime();
  const endMs = new Date(slot.ends_at).getTime();
  if (startMs <= nowMs) {
    throw new Error('This slot is in the past and can no longer be booked.');
  }

  const balance = getMemberBalance(db, learnerId);
  if (balance < offer.credit_cost) {
    throw new Error(
      `Insufficient credits: your balance is ${balance} credit(s), but this session costs ${offer.credit_cost} credit(s).`,
    );
  }

  const learnerActive = db.bookings.filter(
    (b) => b.learner_id === learnerId && b.status === 'Booked',
  );
  if (learnerActive.length >= 3) {
    throw new Error('Booking limit reached: you already have 3 active (Booked) sessions.');
  }

  for (const active of learnerActive) {
    const otherSlot = db.slots.find((s) => s.id === active.slot_id);
    if (!otherSlot) continue;
    const otherStart = new Date(otherSlot.starts_at).getTime();
    const otherEnd = new Date(otherSlot.ends_at).getTime();
    if (otherStart < endMs && otherEnd > startMs) {
      const otherOffer = db.offers.find((o) => o.id === active.offer_id);
      throw new Error(
        `Schedule overlap: you already have a booked session ("${otherOffer?.title ?? 'Session'}") overlapping this time.`,
      );
    }
  }

  db.seq += 1;
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase();
  const bookingCode = `BK-${db.seq}${suffix}`;
  const bookingId = makeUuid();
  const nowIso = new Date().toISOString();

  slot.status = 'booked';
  slot.booked_by = learnerId;

  db.bookings.push({
    id: bookingId,
    booking_code: bookingCode,
    slot_id: slotId,
    offer_id: offer.id,
    learner_id: learnerId,
    mentor_id: offer.mentor_id,
    credits: offer.credit_cost,
    status: 'Booked',
    created_at: nowIso,
    cancelled_at: null,
    completed_at: null,
  });

  db.ledgerEntries.push({
    id: makeUuid(),
    member_id: learnerId,
    booking_id: bookingId,
    type: 'booking',
    amount: -offer.credit_cost,
    description: `Booked "${offer.title}" (${bookingCode})`,
    created_at: nowIso,
  });

  writeDb(db);

  return {
    booking_id: bookingId,
    booking_code: bookingCode,
    credits: offer.credit_cost,
    balance_after: balance - offer.credit_cost,
  };
}

export function localCancelBooking(bookingId: string, learnerId: string): CancelBookingResult {
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.learner_id !== learnerId) {
    throw new Error('Only the learner who made this booking can cancel it.');
  }
  if (booking.status !== 'Booked') {
    throw new Error(`Only Booked sessions can be cancelled (current status: ${booking.status}).`);
  }

  const slot = db.slots.find((s) => s.id === booking.slot_id);
  const offer = db.offers.find((o) => o.id === booking.offer_id);
  const startsMs = slot ? new Date(slot.starts_at).getTime() : Date.now();
  const isFullRefund = startsMs - Date.now() >= 2 * 60 * 60 * 1000;
  const refundAmount = isFullRefund ? booking.credits : Math.floor(booking.credits * 0.5);
  const nowIso = new Date().toISOString();

  booking.status = 'Cancelled';
  booking.cancelled_at = nowIso;

  if (slot) {
    slot.status = 'open';
    slot.booked_by = null;
  }

  db.ledgerEntries.push({
    id: makeUuid(),
    member_id: learnerId,
    booking_id: bookingId,
    type: 'refund',
    amount: refundAmount,
    description: `Refund for "${offer?.title ?? 'Session'}" (${booking.booking_code})`,
    created_at: nowIso,
  });

  writeDb(db);

  return {
    booking_id: bookingId,
    booking_code: booking.booking_code,
    refund_amount: refundAmount,
    full_refund: isFullRefund,
  };
}

export function localCompleteBooking(bookingId: string, mentorId: string): CompleteBookingResult {
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.mentor_id !== mentorId) {
    throw new Error('Only the mentor who owns this offer can mark the session completed.');
  }
  if (booking.status !== 'Booked') {
    throw new Error(`Only Booked sessions can be marked completed (current status: ${booking.status}).`);
  }

  const slot = db.slots.find((s) => s.id === booking.slot_id);
  const offer = db.offers.find((o) => o.id === booking.offer_id);
  if (slot && Date.now() < new Date(slot.starts_at).getTime()) {
    throw new Error('You can mark this session completed only after its scheduled start time.');
  }

  const nowIso = new Date().toISOString();
  booking.status = 'Completed';
  booking.completed_at = nowIso;

  db.ledgerEntries.push({
    id: makeUuid(),
    member_id: mentorId,
    booking_id: bookingId,
    type: 'earning',
    amount: booking.credits,
    description: `Earned from teaching "${offer?.title ?? 'Session'}" (${booking.booking_code})`,
    created_at: nowIso,
  });

  writeDb(db);

  return {
    booking_id: bookingId,
    booking_code: booking.booking_code,
    credits_earned: booking.credits,
  };
}

export function localRateBooking(
  bookingId: string,
  learnerId: string,
  score: number,
): RateBookingResult {
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    throw new Error('Rating must be an integer between 1 and 5.');
  }
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.learner_id !== learnerId) {
    throw new Error('Only the learner who attended this session can rate it.');
  }
  if (booking.status !== 'Completed') {
    throw new Error('You can only rate sessions after they are marked Completed.');
  }
  if (db.ratings.some((r) => r.booking_id === bookingId)) {
    throw new Error('You have already submitted a rating for this session.');
  }

  db.ratings.push({
    id: makeUuid(),
    booking_id: bookingId,
    offer_id: booking.offer_id,
    learner_id: learnerId,
    score,
    created_at: new Date().toISOString(),
  });

  const offerRatings = db.ratings.filter((r) => r.offer_id === booking.offer_id);
  const count = offerRatings.length;
  const avg = Number(
    (offerRatings.reduce((acc, r) => acc + r.score, 0) / count).toFixed(2),
  );

  const offer = db.offers.find((o) => o.id === booking.offer_id);
  if (offer) {
    offer.rating_avg = avg;
    offer.rating_count = count;
  }

  writeDb(db);

  return {
    booking_id: bookingId,
    offer_id: booking.offer_id,
    score,
    rating_avg: avg,
    rating_count: count,
  };
}

export function localCreateOffer(input: CreateOfferInput): {
  offer_id: string;
  slots_created: number;
} {
  const db = readDb();
  if (!db.members.some((m) => m.id === input.mentor_id)) {
    throw new Error('Mentor profile not found.');
  }
  if (!input.title || input.title.trim().length < 3) {
    throw new Error('Offer title must be at least 3 characters.');
  }
  if (!input.category || input.category.trim().length < 2) {
    throw new Error('Please select or enter a valid category.');
  }
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(input.level)) {
    throw new Error('Level must be Beginner, Intermediate, or Advanced.');
  }
  if (![30, 60].includes(input.duration_minutes)) {
    throw new Error('Session duration must be 30 or 60 minutes.');
  }
  if (input.credit_cost < 1 || input.credit_cost > 5) {
    throw new Error('Credit cost must be between 1 and 5 credits.');
  }
  if (!input.slot_starts || input.slot_starts.length < 1) {
    throw new Error('Add at least one future time slot for your offer.');
  }

  const nowMs = Date.now();
  const seen = new Set<number>();
  for (const iso of input.slot_starts) {
    const startMs = new Date(iso).getTime();
    if (Number.isNaN(startMs) || startMs <= nowMs) {
      throw new Error('All time slots must be strictly in the future.');
    }
    if (seen.has(startMs)) {
      throw new Error('Duplicate time slot detected. Each slot must have a unique start time.');
    }
    seen.add(startMs);
  }

  const offerId = makeUuid();
  db.offers.push({
    id: offerId,
    mentor_id: input.mentor_id,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    level: input.level,
    duration_minutes: input.duration_minutes,
    credit_cost: input.credit_cost,
    rating_avg: 0,
    rating_count: 0,
    created_at: new Date().toISOString(),
  });

  for (const iso of input.slot_starts) {
    const startMs = new Date(iso).getTime();
    const endMs = startMs + input.duration_minutes * 60 * 1000;
    db.slots.push({
      id: makeUuid(),
      offer_id: offerId,
      starts_at: new Date(startMs).toISOString(),
      ends_at: new Date(endMs).toISOString(),
      status: 'open',
      booked_by: null,
    });
  }

  writeDb(db);

  return {
    offer_id: offerId,
    slots_created: input.slot_starts.length,
  };
}

export function localResetDemo(): void {
  const fresh = createInitialDb();
  writeDb(fresh);
}
