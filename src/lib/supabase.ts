import { createClient, SupabaseClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const SUPABASE_URL =
  envUrl && envUrl.trim() !== '' ? envUrl.trim() : 'https://gjcgqphszpdgbouhguht.supabase.co';

export const SUPABASE_ANON_KEY =
  envAnonKey && envAnonKey.trim() !== ''
    ? envAnonKey.trim()
    : 'sb_publishable_VkmVksbyWC9ZBCxeitKoJQ_iy4akErA';

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes('TEMPEL_ANON_KEY') &&
    SUPABASE_ANON_KEY.length > 20
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
