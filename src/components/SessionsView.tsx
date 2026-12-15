import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  List,
  Star,
  XCircle,
} from 'lucide-react';
import {
  computeRefundPreview,
  formatDateTime,
  formatDayHeader,
  formatTimeOnly,
} from '../lib/format';
import type { Booking, BookingStatus } from '../types/skillswap';
import { CreditCoinIcon } from './CreditCoinIcon';
import { SkillIcon } from './SkillIconMapper';

interface SessionsViewProps {
  bookings: Booking[];
  onCancelBooking: (bookingId: string) => Promise<void>;
  onRateBooking: (bookingId: string, score: number) => Promise<void>;
  onGoToMarketplace: () => void;
}

type FilterStatus = 'All' | BookingStatus;
type ViewMode = 'list' | 'calendar';

export function SessionsView({
  bookings,
  onCancelBooking,
  onRateBooking,
  onGoToMarketplace,
}: SessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [draftScores, setDraftScores] = useState<Record<string, number>>({});

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) =>
      statusFilter === 'All' ? true : b.status === statusFilter,
    );
  }, [bookings, statusFilter]);

  const calendarGroups = useMemo(() => {
    const upcomingBooked = bookings
      .filter((b) => b.status === 'Booked' && b.slot)
      .sort(
        (a, b) =>
          new Date(a.slot!.starts_at).getTime() - new Date(b.slot!.starts_at).getTime(),
      );

    const groups = new Map<string, { label: string; items: Booking[] }>();
    for (const b of upcomingBooked) {
      const iso = b.slot!.starts_at;
      const dayKey = new Date(iso).toISOString().slice(0, 10);
      const existing = groups.get(dayKey);
      if (existing) {
        existing.items.push(b);
      } else {
        groups.set(dayKey, { label: formatDayHeader(iso), items: [b] });
      }
    }
    return Array.from(groups.entries());
  }, [bookings]);

  const activeBookedCount = bookings.filter((b) => b.status === 'Booked').length;

  const handleConfirmCancel = async (bookingId: string) => {
    setBusyBookingId(bookingId);
    try {
      await onCancelBooking(bookingId);
      setConfirmCancelId(null);
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSubmitRating = async (bookingId: string) => {
    const score = draftScores[bookingId] ?? 5;
    setBusyBookingId(bookingId);
    try {
      await onRateBooking(bookingId, score);
    } finally {
      setBusyBookingId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl">
            My Sessions
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeBookedCount}/3 active
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {viewMode === 'list' && (
            <div className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
              {(['All', 'Booked', 'Completed', 'Cancelled'] as FilterStatus[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'list' && (
        <>
          {filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#131C31]">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                {bookings.length === 0
                  ? 'No booked sessions yet'
                  : `No ${statusFilter.toLowerCase()} sessions`}
              </p>
              <button
                type="button"
                onClick={onGoToMarketplace}
                className="mt-3 h-9 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {filteredBookings.map((booking) => {
                const isBooked = booking.status === 'Booked';
                const isCompleted = booking.status === 'Completed';
                const isCancelled = booking.status === 'Cancelled';
                const isBusy = busyBookingId === booking.id;
                const startsAt = booking.slot?.starts_at;
                const endsAt = booking.slot?.ends_at;

                const refundInfo =
                  isBooked && startsAt
                    ? computeRefundPreview(startsAt, booking.credits)
                    : null;

                const selectedScore = draftScores[booking.id] ?? 5;

                return (
                  <article
                    key={booking.id}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#131C31] md:p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <SkillIcon
                          title={booking.offer?.title}
                          category={booking.offer?.category}
                        />
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="font-display text-sm font-semibold leading-snug text-slate-900 dark:text-white sm:text-base">
                            {booking.offer?.title ?? 'Skill Session'}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {booking.mentor?.name ?? 'Mentor'}
                            {startsAt && endsAt && (
                              <> · {formatDateTime(startsAt)} – {formatTimeOnly(endsAt)}</>
                            )}
                          </p>
                          <p className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>{booking.booking_code} · {booking.credits}</span>
                            <CreditCoinIcon className="h-3.5 w-3.5" />
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0">
                        {isBooked && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                            <Clock className="h-3.5 w-3.5" />
                            Booked
                          </span>
                        )}
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Done
                          </span>
                        )}
                        {isCancelled && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <XCircle className="h-3.5 w-3.5" />
                            Cancelled
                          </span>
                        )}
                      </span>
                    </div>

                    {(isBooked || isCompleted) && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {isBooked && refundInfo && (
                          <div className="flex w-full justify-end">
                            {confirmCancelId === booking.id ? (
                              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleConfirmCancel(booking.id)}
                                  className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 sm:flex-none"
                                >
                                  {isBusy ? (
                                    'Cancelling...'
                                  ) : (
                                    <>
                                      <span>Confirm (+{refundInfo.refundAmount}</span>
                                      <CreditCoinIcon className="h-3.5 w-3.5" />
                                      <span>)</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmCancelId(null)}
                                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(booking.id)}
                                className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 sm:w-auto"
                              >
                                <span>Cancel (Refund {refundInfo.refundAmount}</span>
                                <CreditCoinIcon className="h-3.5 w-3.5" />
                                <span>)</span>
                              </button>
                            )}
                          </div>
                        )}

                        {isCompleted && (
                          <div className="flex w-full flex-wrap items-center justify-between gap-2">
                            {booking.rating ? (
                              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                <span>Rated:</span>
                                <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                                  {booking.rating.score}/5
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                </span>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1" role="radiogroup" aria-label="Session rating">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                      onClick={() =>
                                        setDraftScores((prev) => ({
                                          ...prev,
                                          [booking.id]: star,
                                        }))
                                      }
                                      className="flex h-8 w-7 items-center justify-center rounded transition-transform hover:scale-110"
                                    >
                                      <Star
                                        className={`h-4 w-4 ${
                                          star <= selectedScore
                                            ? 'fill-amber-400 text-amber-500'
                                            : 'text-slate-300 dark:text-slate-600'
                                        }`}
                                      />
                                    </button>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleSubmitRating(booking.id)}
                                  className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  {isBusy ? 'Saving...' : 'Submit Rating'}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {viewMode === 'calendar' && (
        <div>
          {calendarGroups.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#131C31]">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                No upcoming booked sessions
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {calendarGroups.map(([dayKey, group]) => (
                <div
                  key={dayKey}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31]"
                >
                  <h3 className="border-b border-slate-100 pb-2 font-display text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
                    {group.label}
                  </h3>
                  <ul className="mt-2.5 space-y-2.5">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {item.offer?.title}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {item.mentor?.name} · {item.booking_code}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                          {item.slot ? formatTimeOnly(item.slot.starts_at) : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
