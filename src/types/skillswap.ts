export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';
export type LedgerType = 'booking' | 'refund' | 'earning';
export type AppTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  bio: string;
  avatar_color: string;
  credits_start: number;
  created_at: string;
}

export interface MemberBalance {
  member_id: string;
  name: string;
  credits_start: number;
  ledger_sum: number;
  balance: number;
}

export interface Slot {
  id: string;
  offer_id: string;
  starts_at: string;
  ends_at: string;
  status: 'open' | 'booked';
  booked_by: string | null;
}

export interface Offer {
  id: string;
  mentor_id: string;
  title: string;
  description: string;
  category: string;
  level: SkillLevel;
  duration_minutes: 30 | 60;
  credit_cost: number;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  mentor?: Member;
  slots: Slot[];
  open_slots_count: number;
}

export interface Booking {
  id: string;
  booking_code: string;
  slot_id: string;
  offer_id: string;
  learner_id: string;
  mentor_id: string;
  credits: number;
  status: BookingStatus;
  created_at: string;
  cancelled_at: string | null;
  completed_at: string | null;
  offer?: {
    id: string;
    title: string;
    category: string;
    level: SkillLevel;
    duration_minutes: number;
  };
  slot?: {
    id: string;
    starts_at: string;
    ends_at: string;
  };
  learner?: Member;
  mentor?: Member;
  rating?: {
    id: string;
    score: number;
    created_at: string;
  } | null;
}

export interface LedgerEntry {
  id: string;
  member_id: string;
  booking_id: string | null;
  type: LedgerType;
  amount: number;
  description: string;
  created_at: string;
  booking?: {
    booking_code: string;
    offer?: {
      title: string;
    } | null;
  } | null;
}

export interface MentorLeaderboardRow {
  mentor_id: string;
  name: string;
  avatar_color: string;
  completed_sessions: number;
  credits_earned: number;
  avg_rating: number;
}

export interface BookSlotResult {
  booking_id: string;
  booking_code: string;
  credits: number;
  balance_after: number;
}

export interface CancelBookingResult {
  booking_id: string;
  booking_code: string;
  refund_amount: number;
  full_refund: boolean;
}

export interface CompleteBookingResult {
  booking_id: string;
  booking_code: string;
  credits_earned: number;
}

export interface RateBookingResult {
  booking_id: string;
  offer_id: string;
  score: number;
  rating_avg: number;
  rating_count: number;
}

export interface CreateOfferInput {
  mentor_id: string;
  title: string;
  description: string;
  category: string;
  level: SkillLevel;
  duration_minutes: 30 | 60;
  credit_cost: number;
  slot_starts: string[];
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}
