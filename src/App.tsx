import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { BookingModal } from './components/BookingModal';
import { CreditCoinIcon } from './components/CreditCoinIcon';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { Navbar } from './components/Navbar';
import { SessionsView } from './components/SessionsView';
import { SetupNotice } from './components/SetupNotice';
import { ToastStack } from './components/ToastStack';
import { WalletView } from './components/WalletView';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  fetchWorkspaceData,
  rateBooking,
  resetDemoData,
  type WorkspacePayload,
} from './lib/api';
import { isSupabaseConfigured } from './lib/supabase';
import type {
  AppTab,
  BookSlotResult,
  CreateOfferInput,
  Offer,
  ToastMessage,
} from './types/skillswap';

const STORAGE_MEMBER_KEY = 'skillswap_selected_member_id';
const STORAGE_THEME_KEY = 'skillswap_dark_mode';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('marketplace');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      // Default to dark slate/navy dashboard aesthetic unless user toggled light mode
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_MEMBER_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, String(darkMode));
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, detail?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, tone, title, detail }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadWorkspace = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchWorkspaceData();
      setWorkspace(data);
      setSelectedMemberId((prev) => {
        const stillExists = data.members.some((m) => m.id === prev);
        if (stillExists) return prev;
        const preferred =
          data.members.find((m) => m.name === 'Sofia Morales') ?? data.members[0];
        const nextId = preferred?.id ?? '';
        try {
          if (nextId) localStorage.setItem(STORAGE_MEMBER_KEY, nextId);
        } catch {
          // Ignore storage errors
        }
        return nextId;
      });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to fetch data from database.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace(true);
  }, [loadWorkspace]);

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    try {
      localStorage.setItem(STORAGE_MEMBER_KEY, memberId);
    } catch {
      // Ignore storage errors
    }
    const chosen = workspace?.members.find((m) => m.id === memberId);
    if (chosen) {
      pushToast('info', `Switched to ${chosen.name}`, 'Wallet, sessions, and Mentor Desk updated.');
    }
  };

  const currentMember = useMemo(
    () => workspace?.members.find((m) => m.id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const currentBalanceInfo = useMemo(
    () => workspace?.balances.find((b) => b.member_id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const currentBalance = currentBalanceInfo?.balance ?? currentMember?.credits_start ?? 10;

  const myLearnerBookings = useMemo(
    () => (workspace?.bookings ?? []).filter((b) => b.learner_id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const myActiveBookingsCount = useMemo(
    () => myLearnerBookings.filter((b) => b.status === 'Booked').length,
    [myLearnerBookings],
  );

  const myMentorBookings = useMemo(
    () => (workspace?.bookings ?? []).filter((b) => b.mentor_id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const myOffers = useMemo(
    () => (workspace?.offers ?? []).filter((o) => o.mentor_id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const myLedgerEntries = useMemo(
    () => (workspace?.ledgerEntries ?? []).filter((l) => l.member_id === selectedMemberId),
    [workspace, selectedMemberId],
  );

  const handleBookSlot = async (slotId: string): Promise<BookSlotResult> => {
    if (!selectedMemberId) {
      throw new Error('Select a demo member first.');
    }
    try {
      const result = await bookSlot(slotId, selectedMemberId);
      await loadWorkspace(false);
      pushToast(
        'success',
        `Session booked (${result.booking_code})`,
        `${result.credits} credit(s) used. New balance: ${result.balance_after} credits.`,
      );
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Booking failed.';
      pushToast('error', 'Booking blocked', msg);
      throw err;
    }
  };

  const handleCancelBooking = async (bookingId: string): Promise<void> => {
    if (!selectedMemberId) return;
    try {
      const result = await cancelBooking(bookingId, selectedMemberId);
      await loadWorkspace(false);
      pushToast(
        'success',
        `Booking ${result.booking_code} cancelled`,
        `${result.refund_amount} credit(s) refunded.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cancellation failed.';
      pushToast('error', 'Unable to cancel booking', msg);
      throw err;
    }
  };

  const handleCompleteBooking = async (bookingId: string): Promise<void> => {
    if (!selectedMemberId) return;
    try {
      const result = await completeBooking(bookingId, selectedMemberId);
      await loadWorkspace(false);
      pushToast(
        'success',
        `Session ${result.booking_code} completed`,
        `+${result.credits_earned} credit(s) added to your wallet.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Completion failed.';
      pushToast('error', 'Cannot complete session', msg);
      throw err;
    }
  };

  const handleRateBooking = async (bookingId: string, score: number): Promise<void> => {
    if (!selectedMemberId) return;
    try {
      const result = await rateBooking(bookingId, selectedMemberId, score);
      await loadWorkspace(false);
      pushToast(
        'success',
        `Rating saved (${result.score}/5)`,
        `Offer average updated to ${Number(result.rating_avg).toFixed(1)} (${result.rating_count} rating${result.rating_count === 1 ? '' : 's'}).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Rating failed.';
      pushToast('error', 'Unable to submit rating', msg);
      throw err;
    }
  };

  const handleCreateOffer = async (input: CreateOfferInput): Promise<void> => {
    try {
      const result = await createOffer(input);
      await loadWorkspace(false);
      pushToast(
        'success',
        'Skill offer published',
        `Added to Marketplace with ${result.slots_created} open time slot(s).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create offer.';
      pushToast('error', 'Offer creation failed', msg);
      throw err;
    }
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    setLoadError(null);
    setBookingOffer(null);
    try {
      await resetDemoData();
      await loadWorkspace(false);
      pushToast(
        'success',
        'Demo data restored',
        'All demo members, offers, and 7-day slots have been reset.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reset failed.';
      setLoadError(msg);
      pushToast('error', 'Reset Demo failed', msg);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 pb-20 text-slate-900 transition-colors dark:bg-[#0B1120] dark:text-slate-100 md:pb-8">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={workspace?.members ?? []}
        balances={workspace?.balances ?? []}
        currentMemberId={selectedMemberId}
        onSelectMember={handleSelectMember}
        onResetDemo={handleResetDemo}
        canReset={true}
        isResetting={isResetting}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-4 md:py-5 lg:px-6 lg:py-6">
        {/* Compact Summary Strip */}
        <section
          aria-label="Platform overview"
          className="mb-5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111A2E] sm:p-4 lg:mb-6 lg:px-5"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl lg:text-2xl">
                Teach what you know. Learn what you need.
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Peer time-credit exchange — 10 starting credits per student.
              </p>
            </div>

            {currentMember && (
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:shrink-0">
                <div className="hidden rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700/70 dark:bg-[#16213B] md:block">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Member
                  </p>
                  <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {currentMember.name}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700/70 dark:bg-[#16213B]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Wallet
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-mono text-base font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                    <span>{currentBalance}</span>
                    <CreditCoinIcon className="h-4 w-4" />
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700/70 dark:bg-[#16213B]">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Active Bookings
                  </p>
                  <p className="font-mono text-base font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {myActiveBookingsCount} / 3
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {isSupabaseConfigured && loadError && !workspace ? (
          <SetupNotice
            mode="schema-error"
            errorMessage={loadError}
            onRetry={() => loadWorkspace(true)}
          />
        ) : loading && !workspace ? (
          <div aria-busy="true" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
              />
            ))}
          </div>
        ) : workspace ? (
          <>
            {loadError && (
              <div
                role="alert"
                className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-100"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {loadError}
                </span>
                <button
                  type="button"
                  onClick={() => loadWorkspace(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1 text-xs font-medium hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            )}

            {activeTab === 'marketplace' && (
              <MarketplaceView
                offers={workspace.offers}
                bookings={workspace.bookings}
                currentMemberId={selectedMemberId}
                onSelectOffer={(offer) => setBookingOffer(offer)}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletView
                member={currentMember}
                balanceInfo={currentBalanceInfo}
                entries={myLedgerEntries}
              />
            )}

            {activeTab === 'sessions' && (
              <SessionsView
                bookings={myLearnerBookings}
                onCancelBooking={handleCancelBooking}
                onRateBooking={handleRateBooking}
                onGoToMarketplace={() => setActiveTab('marketplace')}
              />
            )}

            {activeTab === 'mentor' && (
              <MentorDeskView
                currentMemberId={selectedMemberId}
                myOffers={myOffers}
                mentorBookings={myMentorBookings}
                onCreateOffer={handleCreateOffer}
                onCompleteBooking={handleCompleteBooking}
              />
            )}
          </>
        ) : null}
      </main>

      {bookingOffer && (
        <BookingModal
          offer={bookingOffer}
          currentBalance={currentBalance}
          onClose={() => setBookingOffer(null)}
          onConfirmBook={handleBookSlot}
          onGoToSessions={() => setActiveTab('sessions')}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
