import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    rawUrl.startsWith('https://') &&
    !rawUrl.includes('placeholder-supabase') &&
    !rawUrl.includes('your-supabase-project-id') &&
    !rawAnonKey.includes('placeholder-anon-key') &&
    !rawAnonKey.includes('your-supabase-anon-key')
);

const supabaseUrl = isSupabaseConfigured ? rawUrl : 'https://placeholder-supabase.supabase.co';
const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : 'placeholder-anon-key';

export const BOOK_COVERS_BUCKET = 'book-covers';

// Public client using ONLY the anon key. Service role keys must NEVER appear in frontend code.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
