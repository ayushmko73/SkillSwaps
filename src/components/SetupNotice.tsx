import { Database, ExternalLink } from 'lucide-react';

interface SetupNoticeProps {
  mode: 'missing-env' | 'schema-error';
  errorMessage?: string;
  onRetry?: () => void;
}

export function SetupNotice({ mode, errorMessage, onRetry }: SetupNoticeProps) {
  return (
    <section className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <Database className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            {mode === 'missing-env'
              ? 'Connect Supabase to Launch SkillSwap'
              : 'Database Setup Required'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {mode === 'missing-env'
              ? 'SkillSwap stores members, time-credit ledgers, bookings, and ratings in Supabase Postgres. Add your project URL and public anon key to continue.'
              : 'SkillSwap reached Supabase, but could not load the required tables or RPC functions yet.'}
          </p>

          {errorMessage && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-mono text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
              {errorMessage}
            </div>
          )}

          <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">
                1. Create a Supabase project
              </span>{' '}
              and open the SQL Editor.
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">
                2. Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">supabase_schema.sql</code>
              </span>{' '}
              to create all tables, views, RPC functions, and initial seed data.
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-white">
                3. Configure environment variables
              </span>{' '}
              in <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">.env</code> (or your deployment dashboard):
              <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key`}
              </pre>
            </li>
          </ol>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                Retry Connection
              </button>
            )}
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Open Supabase Dashboard</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
