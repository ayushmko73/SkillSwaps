import {
  ArrowLeftRight,
  CalendarDays,
  GraduationCap,
  Moon,
  RotateCcw,
  Store,
  Sun,
  Wallet,
} from 'lucide-react';
import type { AppTab, Member, MemberBalance } from '../types/skillswap';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  members: Member[];
  balances: MemberBalance[];
  currentMemberId: string;
  onSelectMember: (id: string) => void;
  onResetDemo: () => void;
  canReset: boolean;
  isResetting: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  desktopLabel: string;
  compactLabel: string;
  icon: typeof Store;
}> = [
  { id: 'marketplace', desktopLabel: 'Marketplace', compactLabel: 'Market', icon: Store },
  { id: 'wallet', desktopLabel: 'Credit Wallet', compactLabel: 'Wallet', icon: Wallet },
  { id: 'sessions', desktopLabel: 'My Sessions', compactLabel: 'Sessions', icon: CalendarDays },
  { id: 'mentor', desktopLabel: 'Mentor Desk', compactLabel: 'Mentor', icon: GraduationCap },
];

export function Navbar({
  activeTab,
  onSelectTab,
  members,
  balances,
  currentMemberId,
  onSelectMember,
  onResetDemo,
  canReset,
  isResetting,
  darkMode,
  onToggleDarkMode,
}: NavbarProps) {
  const balanceMap = new Map(balances.map((b) => [b.member_id, b.balance]));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800/90 dark:bg-[#0B1120]/95">
        <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-6">
          {/* Row 1: Brand + Tablet/Desktop Inline Nav + Controls */}
          <div className="flex h-13 items-center justify-between gap-2 lg:h-14 lg:gap-4">
            {/* Brand */}
            <button
              type="button"
              onClick={() => onSelectTab('marketplace')}
              className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 via-indigo-500 to-teal-400 text-white shadow-xs">
                <ArrowLeftRight className="h-4 w-4" />
              </span>
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white lg:text-lg">
                SkillSwap
              </span>
            </button>

            {/* Tablet (768–1023px) & Desktop (1024px+) Single-Row Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-3 lg:gap-5"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`relative py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 lg:text-sm ${
                      active
                        ? 'text-blue-600 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="lg:hidden">{item.compactLabel}</span>
                    <span className="hidden lg:inline">{item.desktopLabel}</span>
                    {active && (
                      <span className="absolute inset-x-0 -bottom-[11px] h-0.5 bg-blue-600 dark:bg-blue-500 lg:-bottom-[13px]" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Roll No always visible in slim header across mobile, tablet, desktop */}
              <span className="inline-flex h-8 items-center rounded-md border border-amber-300 bg-amber-50 px-2 font-mono text-[11px] font-semibold text-amber-800 whitespace-nowrap shrink-0 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 lg:h-9 lg:rounded-lg lg:px-2.5 lg:text-xs">
                Roll No: 2601030143
              </span>

              {/* Tablet + Desktop Inline Switcher & Reset */}
              <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
                <label htmlFor="desktop-member-switcher" className="sr-only">
                  Select demo member
                </label>
                <select
                  id="desktop-member-switcher"
                  value={currentMemberId}
                  onChange={(e) => onSelectMember(e.target.value)}
                  disabled={members.length === 0}
                  className="h-8 w-[126px] truncate rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#131C31] dark:text-slate-100 dark:hover:border-slate-600 lg:h-9 lg:w-[190px] lg:rounded-lg lg:px-3 lg:text-sm"
                >
                  {members.length === 0 ? (
                    <option value="">Loading...</option>
                  ) : (
                    members.map((m) => {
                      const bal = balanceMap.get(m.id) ?? m.credits_start;
                      return (
                        <option key={m.id} value={m.id}>
                          {m.name} ({bal} cr)
                        </option>
                      );
                    })
                  )}
                </select>

                <button
                  type="button"
                  onClick={onResetDemo}
                  disabled={isResetting || !canReset}
                  title="Reset Demo"
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700/80 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800 lg:h-9 lg:gap-1.5 lg:rounded-lg lg:px-3 lg:text-sm"
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                  <span className="lg:hidden">{isResetting ? '...' : 'Reset'}</span>
                  <span className="hidden lg:inline">{isResetting ? 'Resetting...' : 'Reset Demo'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shrink-0 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700/80 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800 lg:h-9 lg:w-9 lg:rounded-lg"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5 lg:h-4 lg:w-4" /> : <Moon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile (< 768px) Slim Utility Row: Member Switcher + Reset Demo */}
          <div className="flex items-center gap-2 border-t border-slate-100 py-2 dark:border-slate-800/80 md:hidden">
            <label htmlFor="mobile-member-switcher" className="sr-only">
              Select demo member
            </label>
            <select
              id="mobile-member-switcher"
              value={currentMemberId}
              onChange={(e) => onSelectMember(e.target.value)}
              disabled={members.length === 0}
              className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#131C31] dark:text-slate-100"
            >
              {members.length === 0 ? (
                <option value="">Loading...</option>
              ) : (
                members.map((m) => {
                  const bal = balanceMap.get(m.id) ?? m.credits_start;
                  return (
                    <option key={m.id} value={m.id}>
                      {m.name} ({bal} cr)
                    </option>
                  );
                })
              )}
            </select>

            <button
              type="button"
              onClick={onResetDemo}
              disabled={isResetting || !canReset}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              <span>{isResetting ? 'Resetting...' : 'Reset Demo'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile (< 768px) Thumb-Friendly Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-[#0B1120]/95"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-t-2 border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.compactLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
