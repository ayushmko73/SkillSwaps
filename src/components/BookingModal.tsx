import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, AlertCircle, X } from 'lucide-react';
import { formatDateTime, formatTimeOnly } from '../lib/format';
import type { BookSlotResult, Offer, Slot } from '../types/skillswap';
import { CreditCoinIcon } from './CreditCoinIcon';

interface BookingModalProps {
  offer: Offer;
  currentBalance: number;
  onClose: () => void;
  onConfirmBook: (slotId: string) => Promise<BookSlotResult>;
  onGoToSessions: () => void;
}

export function BookingModal({
  offer,
  currentBalance,
  onClose,
  onConfirmBook,
  onGoToSessions,
}: BookingModalProps) {
  const nowMs = Date.now();
  const openFutureSlots = offer.slots
    .filter((s) => s.status === 'open' && new Date(s.starts_at).getTime() > nowMs)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  const [selectedSlotId, setSelectedSlotId] = useState<string>(openFutureSlots[0]?.id ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookSlotResult | null>(null);

  const selectedSlot: Slot | undefined = openFutureSlots.find((s) => s.id === selectedSlotId);

  const handleConfirm = async () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await onConfirmBook(selectedSlotId);
      setConfirmation(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
    >
      <div className="mx-1 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-[#131C31] sm:mx-auto">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-[#131C31] sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {offer.category} · {offer.level} · {offer.duration_minutes} min
            </p>
            <h2
              id="booking-modal-title"
              className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-white"
            >
              {confirmation ? 'Booking Confirmed' : offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 sm:min-h-[36px] sm:min-w-[36px]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-4 sm:px-6 sm:py-5">
          {confirmation ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                    Your seat is reserved with {offer.mentor?.name ?? 'Mentor'}.
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-800 dark:text-emerald-300">
                    <span>{confirmation.credits}</span>
                    <CreditCoinIcon className="h-3.5 w-3.5" />
                    <span>used for this session.</span>
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-2 sm:gap-4">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Booking ID</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {confirmation.booking_code}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">New Balance</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    <span>{confirmation.balance_after}</span>
                    <CreditCoinIcon className="h-4 w-4" />
                  </dd>
                </div>
                {selectedSlot && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Scheduled Time</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">
                      {formatDateTime(selectedSlot.starts_at)} – {formatTimeOnly(selectedSlot.ends_at)}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[40px] sm:w-auto"
                >
                  Stay in Marketplace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToSessions();
                  }}
                  className="min-h-[44px] w-full rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 sm:min-h-[40px] sm:w-auto"
                >
                  View in My Sessions
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-slate-600 dark:text-slate-300">
                  Mentor: <strong className="text-slate-900 dark:text-white">{offer.mentor?.name}</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                  <span>Cost:</span>
                  <strong>{offer.credit_cost}</strong>
                  <CreditCoinIcon className="h-3.5 w-3.5" />
                  <span>· Balance:</span>
                  <strong>{currentBalance}</strong>
                  <CreditCoinIcon className="h-3.5 w-3.5" />
                </span>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
                  Choose an open slot (next 7 days)
                </p>
                {openFutureSlots.length === 0 ? (
                  <p className="rounded-lg border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    No open future slots remain for this offer.
                  </p>
                ) : (
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {openFutureSlots.map((slot) => {
                      const active = slot.id === selectedSlotId;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            setErrorMsg(null);
                          }}
                          className={`flex min-h-[44px] w-full flex-col gap-1 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors sm:flex-row sm:items-center sm:justify-between ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 text-slate-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                            {formatDateTime(slot.starts_at)}
                          </span>
                          <span className="flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            ends {formatTimeOnly(slot.ends_at)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[40px] sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting || openFutureSlots.length === 0}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:w-auto"
                >
                  {submitting ? (
                    'Booking...'
                  ) : (
                    <>
                      <span>Confirm Booking ({offer.credit_cost}</span>
                      <CreditCoinIcon className="h-4 w-4" />
                      <span>)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
