import { ArrowDownLeft, ArrowUpRight, Download, RotateCcw } from 'lucide-react';
import { exportLedgerCsv, formatShortDate } from '../lib/format';
import type { LedgerEntry, Member, MemberBalance } from '../types/skillswap';
import { CreditCoinIcon } from './CreditCoinIcon';

interface WalletViewProps {
  member: Member | undefined;
  balanceInfo: MemberBalance | undefined;
  entries: LedgerEntry[];
}

export function WalletView({ member, balanceInfo, entries }: WalletViewProps) {
  const liveBalance = balanceInfo?.balance ?? member?.credits_start ?? 10;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl">
            Credit Wallet
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {member?.name ?? 'Member'} · Transaction ledger
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportLedgerCsv(member?.name ?? 'member', entries)}
          disabled={entries.length === 0}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Mobile: stacked | Tablet: compact summary + table | Desktop: side-by-side */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <aside className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31] lg:col-span-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Available Balance
          </p>
          <p className="mt-1 inline-flex items-center gap-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums lg:text-3xl">
            <span>{liveBalance}</span>
            <CreditCoinIcon className="h-5 w-5" />
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Transactions</span>
            <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
              {entries.length}
            </span>
          </div>
        </aside>

        <section aria-labelledby="ledger-heading" className="lg:col-span-9">
          <h3 id="ledger-heading" className="sr-only">
            Transaction History
          </h3>

          {entries.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#131C31]">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                No transactions yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Book or teach a session to see activity here.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile (< 768px): Compact Stacked Ledger Rows */}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#131C31] md:hidden">
                {entries.map((entry) => {
                  const isPositive = entry.amount > 0;
                  const isZero = entry.amount === 0;
                  return (
                    <div key={`row-${entry.id}`} className="space-y-1.5 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-slate-800 dark:text-slate-200">
                          {entry.type === 'booking' && (
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                          )}
                          {entry.type === 'earning' && (
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {entry.type === 'refund' && (
                            <RotateCcw className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          )}
                          {entry.type}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums ${
                            isPositive
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isZero
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          <span>{isPositive ? `+${entry.amount}` : entry.amount}</span>
                          <CreditCoinIcon className="h-3.5 w-3.5" />
                        </span>
                      </div>

                      <p className="text-xs leading-snug text-slate-700 dark:text-slate-300">
                        {entry.description}
                      </p>

                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{formatShortDate(entry.created_at)}</span>
                        <span>{entry.booking?.booking_code ?? '—'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tablet & Desktop (768px+): Compact Ledger Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31] md:block">
                <table className="w-full border-collapse text-left text-xs lg:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="px-3.5 py-2.5">Date</th>
                      <th className="px-3.5 py-2.5">Type</th>
                      <th className="px-3.5 py-2.5">Session</th>
                      <th className="px-3.5 py-2.5">Details</th>
                      <th className="px-3.5 py-2.5 text-right">Credits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {entries.map((entry) => {
                      const isPositive = entry.amount > 0;
                      const isZero = entry.amount === 0;
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-3.5 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {formatShortDate(entry.created_at)}
                          </td>
                          <td className="px-3.5 py-2.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-slate-800 dark:text-slate-200">
                              {entry.type === 'booking' && (
                                <ArrowUpRight className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                              )}
                              {entry.type === 'earning' && (
                                <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                              {entry.type === 'refund' && (
                                <RotateCcw className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                              )}
                              {entry.type}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {entry.booking?.booking_code ?? '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300">
                            {entry.description}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                              isPositive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isZero
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            <span className="inline-flex items-center justify-end gap-1">
                              <span>{isPositive ? `+${entry.amount}` : entry.amount}</span>
                              <CreditCoinIcon className="h-3.5 w-3.5" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
