import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Clock, Plus, Trash2, XCircle } from 'lucide-react';
import { formatDateTime, formatTimeOnly } from '../lib/format';
import type { Booking, CreateOfferInput, Offer, SkillLevel } from '../types/skillswap';
import { CreditCoinIcon } from './CreditCoinIcon';
import { SkillIcon } from './SkillIconMapper';

interface MentorDeskViewProps {
  currentMemberId: string;
  myOffers: Offer[];
  mentorBookings: Booking[];
  onCreateOffer: (input: CreateOfferInput) => Promise<void>;
  onCompleteBooking: (bookingId: string) => Promise<void>;
}

const CATEGORIES = [
  'Coding',
  'Design',
  'Dance',
  'Singing',
  'Music',
  'Academics',
  'Languages',
];

function getDefaultSlotValue(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T${pad(tomorrow.getHours())}:00`;
}

export function MentorDeskView({
  currentMemberId,
  myOffers,
  mentorBookings,
  onCreateOffer,
  onCompleteBooking,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Coding');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [duration, setDuration] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [description, setDescription] = useState('');
  const [slotDraft, setSlotDraft] = useState(getDefaultSlotValue);
  const [slots, setSlots] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const sortedBookings = useMemo(() => {
    return [...mentorBookings].sort((a, b) => {
      const aTime = a.slot ? new Date(a.slot.starts_at).getTime() : 0;
      const bTime = b.slot ? new Date(b.slot.starts_at).getTime() : 0;
      return aTime - bTime;
    });
  }, [mentorBookings]);

  const handleAddSlot = () => {
    setFormError(null);
    if (!slotDraft) {
      setFormError('Choose a date and time before adding a slot.');
      return;
    }
    const parsed = new Date(slotDraft);
    if (Number.isNaN(parsed.getTime())) {
      setFormError('Invalid date/time format.');
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setFormError('Time slots must be strictly in the future.');
      return;
    }
    const iso = parsed.toISOString();
    if (slots.includes(iso)) {
      setFormError('That exact slot time is already in your list.');
      return;
    }
    setSlots((prev) => [...prev, iso].sort());
  };

  const handleRemoveSlot = (iso: string) => {
    setSlots((prev) => prev.filter((s) => s !== iso));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Please enter a skill title (at least 3 characters).');
      return;
    }
    if (creditCost < 1 || creditCost > 5) {
      setFormError('Credit cost must be between 1 and 5.');
      return;
    }
    if (slots.length === 0) {
      setFormError('Add at least one future time slot.');
      return;
    }

    const nowMs = Date.now();
    if (slots.some((s) => new Date(s).getTime() <= nowMs)) {
      setFormError('One of your selected slots is now in the past. Please remove it.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateOffer({
        mentor_id: currentMemberId,
        title: title.trim(),
        description: description.trim(),
        category,
        level,
        duration_minutes: duration,
        credit_cost: creditCost,
        slot_starts: slots,
      });
      setTitle('');
      setDescription('');
      setSlots([]);
      setSlotDraft(getDefaultSlotValue());
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create offer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (bookingId: string) => {
    setCompletingId(bookingId);
    try {
      await onCompleteBooking(bookingId);
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl">
          Mentor Desk
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Create skill offers and mark started sessions complete to earn credits.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Create Offer Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#131C31] md:p-5 lg:col-span-5"
        >
          <h3
            id="create-offer-heading"
            className="font-display text-base font-semibold text-slate-900 dark:text-white"
          >
            Create Offer
          </h3>

          <form onSubmit={handleSubmit} className="mt-3 space-y-3">
            <div>
              <label
                htmlFor="offer-title"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., PostgreSQL Indexing Fundamentals"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:text-black focus:placeholder:text-slate-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:text-black focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black sm:text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:text-black focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black sm:text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) as 30 | 60)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:text-black focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black sm:text-sm"
                >
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Credits (1–5)
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  required
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:text-black focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="offer-description"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Summary (optional)
              </label>
              <input
                id="offer-description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One-line session overview"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:text-black focus:placeholder:text-slate-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black"
              />
            </div>

            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <label
                htmlFor="offer-slot-input"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Future Time Slots
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="offer-slot-input"
                  type="datetime-local"
                  value={slotDraft}
                  onChange={(e) => setSlotDraft(e.target.value)}
                  className="h-10 w-full min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:text-black focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:text-black"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex h-10 w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 sm:w-auto"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot
                </button>
              </div>

              {slots.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {slots.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {formatDateTime(iso)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(iso)}
                        aria-label={`Remove slot ${formatDateTime(iso)}`}
                        className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 w-full rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Publishing...' : 'Publish Offer'}
            </button>
          </form>
        </section>

        {/* Right Pane: Incoming Bookings + My Offers */}
        <div className="space-y-5 lg:col-span-7">
          <section aria-labelledby="mentor-bookings-heading" className="space-y-3">
            <h3
              id="mentor-bookings-heading"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Bookings on Your Offers ({sortedBookings.length})
            </h3>

            {sortedBookings.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
                No learner bookings yet.
              </div>
            ) : (
              <div className="space-y-3">
                {sortedBookings.map((booking) => {
                  const startsAtMs = booking.slot
                    ? new Date(booking.slot.starts_at).getTime()
                    : Number.POSITIVE_INFINITY;
                  const hasStarted = Date.now() >= startsAtMs;
                  const isBooked = booking.status === 'Booked';
                  const isCompleted = booking.status === 'Completed';
                  const isCancelled = booking.status === 'Cancelled';
                  const canComplete = isBooked && hasStarted;
                  const isBusy = completingId === booking.id;

                  return (
                    <article
                      key={booking.id}
                      className="group rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#131C31] md:p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <SkillIcon
                            title={booking.offer?.title}
                            category={booking.offer?.category}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                              {booking.offer?.title ?? 'Skill Offer'}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {booking.learner?.name ?? 'Learner'}
                              {booking.slot && (
                                <> · {formatDateTime(booking.slot.starts_at)} – {formatTimeOnly(booking.slot.ends_at)}</>
                              )}
                            </p>
                            <p className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>{booking.booking_code} · +{booking.credits}</span>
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

                      {isBooked && (
                        <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={!canComplete || isBusy}
                            onClick={() => handleComplete(booking.id)}
                            className={`inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:w-auto ${
                              canComplete
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400'
                            }`}
                          >
                            {isBusy ? (
                              'Completing...'
                            ) : canComplete ? (
                              <>
                                <span>Mark Completed (+{booking.credits}</span>
                                <CreditCoinIcon className="h-3.5 w-3.5" />
                                <span>)</span>
                              </>
                            ) : (
                              'Unlocks at Start Time'
                            )}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="my-offers-heading" className="space-y-2.5">
            <h3
              id="my-offers-heading"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Your Published Offers ({myOffers.length})
            </h3>
            {myOffers.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
                No published offers yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {myOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="group flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#131C31]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <SkillIcon title={offer.title} category={offer.category} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 dark:text-white">
                          {offer.title}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{offer.duration_minutes}m · {offer.credit_cost}</span>
                          <CreditCoinIcon className="h-3.5 w-3.5" />
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                      {offer.open_slots_count}/{offer.slots.length} open
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
