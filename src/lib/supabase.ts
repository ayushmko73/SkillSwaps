import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const looksLikePlaceholder = (val: string) =>
  !val ||
  val.includes('your-project-id') ||
  val.includes('your-supabase-anon-key') ||
  val === 'undefined';

export const isSupabaseConfigured =
  !looksLikePlaceholder(rawUrl) &&
  !looksLikePlaceholder(rawAnonKey) &&
  /^https?:\/\//i.test(rawUrl);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
