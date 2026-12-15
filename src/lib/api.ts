import { isSupabaseConfigured, supabase } from './supabase';
import {
  localBookSlot,
  localCancelBooking,
  localCompleteBooking,
  localCreateOffer,
  localFetchWorkspaceData,
  localRateBooking,
  localResetDemo,
} from './localDemoStore';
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

function extractErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected database error occurred.';
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && error !== null) {
    const errObj = error as { message?: string; details?: string };
    if (errObj.message) return errObj.message;
    if (errObj.details) return errObj.details;
  }
  return 'Request failed. Please try again.';
}

export interface WorkspacePayload {
  members: Member[];
  balances: MemberBalance[];
  offers: Offer[];
  bookings: Booking[];
  ledgerEntries: LedgerEntry[];
  leaderboard: MentorLeaderboardRow[];
}

export async function fetchWorkspaceData(): Promise<WorkspacePayload> {
  if (!isSupabaseConfigured || !supabase) {
    return localFetchWorkspaceData();
  }

  const [
    membersRes,
    balancesRes,
    offersRes,
    slotsRes,
    bookingsRes,
    ratingsRes,
    ledgerRes,
    leaderboardRes,
  ] = await Promise.all([
    supabase.from('members').select('*').order('name', { ascending: true }),
    supabase.from('member_balances').select('*'),
    supabase.from('offers').select('*').order('created_at', { ascending: false }),
    supabase.from('slots').select('*').order('starts_at', { ascending: true }),
    supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    supabase.from('ratings').select('*'),
    supabase.from('ledger_entries').select('*').order('created_at', { ascending: false }),
    supabase.from('mentor_leaderboard').select('*'),
  ]);

  const errors = [
    membersRes.error,
    balancesRes.error,
    offersRes.error,
    slotsRes.error,
    bookingsRes.error,
    ratingsRes.error,
    ledgerRes.error,
    leaderboardRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(extractErrorMessage(errors[0]));
  }

  const members = (membersRes.data ?? []) as Member[];
  const memberById = new Map(members.map((m) => [m.id, m]));

  const slots = (slotsRes.data ?? []) as Slot[];
  const slotsByOffer = new Map<string, Slot[]>();
  const slotById = new Map<string, Slot>();
  for (const s of slots) {
    slotById.set(s.id, s);
    const list = slotsByOffer.get(s.offer_id) ?? [];
    list.push(s);
    slotsByOffer.set(s.offer_id, list);
  }

  const nowMs = Date.now();
  const rawOffers = (offersRes.data ?? []) as Array<
    Omit<Offer, 'mentor' | 'slots' | 'open_slots_count'> & { rating_avg: number | string }
  >;

  const offers: Offer[] = rawOffers.map((raw) => {
    const offerSlots = slotsByOffer.get(raw.id) ?? [];
    const openFutureCount = offerSlots.filter(
      (s) => s.status === 'open' && new Date(s.starts_at).getTime() > nowMs,
    ).length;

    return {
      ...raw,
      rating_avg: Number(raw.rating_avg ?? 0),
      mentor: memberById.get(raw.mentor_id),
      slots: offerSlots,
      open_slots_count: openFutureCount,
    };
  });

  const offerById = new Map(offers.map((o) => [o.id, o]));

  const ratings = (ratingsRes.data ?? []) as Array<{
    id: string;
    booking_id: string;
    score: number;
    created_at: string;
  }>;
  const ratingByBookingId = new Map(ratings.map((r) => [r.booking_id, r]));

  const rawBookings = (bookingsRes.data ?? []) as Booking[];
  const bookings: Booking[] = rawBookings.map((b) => {
    const offer = offerById.get(b.offer_id);
    const slot = slotById.get(b.slot_id);
    const rating = ratingByBookingId.get(b.id) ?? null;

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
  const rawLedger = (ledgerRes.data ?? []) as LedgerEntry[];
  const ledgerEntries: LedgerEntry[] = rawLedger.map((entry) => {
    const linkedBooking = entry.booking_id ? bookingById.get(entry.booking_id) : undefined;
    return {
      ...entry,
      booking: linkedBooking
        ? {
            booking_code: linkedBooking.booking_code,
            offer: linkedBooking.offer ? { title: linkedBooking.offer.title } : null,
          }
        : null,
    };
  });

  const balances = ((balancesRes.data ?? []) as MemberBalance[]).map((b) => ({
    ...b,
    credits_start: Number(b.credits_start),
    ledger_sum: Number(b.ledger_sum),
    balance: Number(b.balance),
  }));

  const leaderboard = ((leaderboardRes.data ?? []) as MentorLeaderboardRow[]).map((row) => ({
    ...row,
    completed_sessions: Number(row.completed_sessions),
    credits_earned: Number(row.credits_earned),
    avg_rating: Number(row.avg_rating),
  }));

  return {
    members,
    balances,
    offers,
    bookings,
    ledgerEntries,
    leaderboard,
  };
}

export async function bookSlot(slotId: string, learnerId: string): Promise<BookSlotResult> {
  if (!isSupabaseConfigured || !supabase) {
    return localBookSlot(slotId, learnerId);
  }
  const { data, error } = await supabase.rpc('book_slot', {
    p_slot_id: slotId,
    p_learner_id: learnerId,
  });
  if (error) throw new Error(extractErrorMessage(error));
  return data as BookSlotResult;
}

export async function cancelBooking(
  bookingId: string,
  learnerId: string,
): Promise<CancelBookingResult> {
  if (!isSupabaseConfigured || !supabase) {
    return localCancelBooking(bookingId, learnerId);
  }
  const { data, error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_learner_id: learnerId,
  });
  if (error) throw new Error(extractErrorMessage(error));
  return data as CancelBookingResult;
}

export async function completeBooking(
  bookingId: string,
  mentorId: string,
): Promise<CompleteBookingResult> {
  if (!isSupabaseConfigured || !supabase) {
    return localCompleteBooking(bookingId, mentorId);
  }
  const { data, error } = await supabase.rpc('complete_booking', {
    p_booking_id: bookingId,
    p_mentor_id: mentorId,
  });
  if (error) throw new Error(extractErrorMessage(error));
  return data as CompleteBookingResult;
}

export async function rateBooking(
  bookingId: string,
  learnerId: string,
  score: number,
): Promise<RateBookingResult> {
  if (!isSupabaseConfigured || !supabase) {
    return localRateBooking(bookingId, learnerId, score);
  }
  const { data, error } = await supabase.rpc('rate_booking', {
    p_booking_id: bookingId,
    p_learner_id: learnerId,
    p_score: score,
  });
  if (error) throw new Error(extractErrorMessage(error));
  return data as RateBookingResult;
}

export async function createOffer(
  input: CreateOfferInput,
): Promise<{ offer_id: string; slots_created: number }> {
  if (!isSupabaseConfigured || !supabase) {
    return localCreateOffer(input);
  }
  const { data, error } = await supabase.rpc('create_offer', {
    p_mentor_id: input.mentor_id,
    p_title: input.title,
    p_description: input.description,
    p_category: input.category,
    p_level: input.level,
    p_duration_minutes: input.duration_minutes,
    p_credit_cost: input.credit_cost,
    p_slot_starts: input.slot_starts,
  });
  if (error) throw new Error(extractErrorMessage(error));
  return data as { offer_id: string; slots_created: number };
}

export async function resetDemoData(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    localResetDemo();
    return;
  }
  const { error } = await supabase.rpc('reset_demo');
  if (error) throw new Error(extractErrorMessage(error));
}
