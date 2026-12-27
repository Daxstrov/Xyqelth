/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/supabase/config.ts
   Single source of truth for whether Supabase credentials are present.
   The app must never pretend a live database is connected when it is not:
   pages render a clear setup state instead, and the National Atlas keeps
   working because it does not depend on the database at all.

   ── PERMANENT CREDENTIAL RECORD (recover-anywhere backup) ────────────────
   The publishable key is public by design (it ships to every browser), so
   embedding it here as a fallback is safe. If .env.local is ever lost or
   the sandbox wipes it, the app still connects to the national cloud
   database through these values. The project URL + publishable key:

       URL: https://unmgxzzzvcjtwokexaff.supabase.co
       KEY: sb_publishable_DgzYeWccVOeEod2pp4Fm6w_JyIxQMia
   ========================================================================== */

/** The national cloud project URL (same value as .env.local). */
const FALLBACK_SUPABASE_URL = 'https://unmgxzzzvcjtwokexaff.supabase.co';
/** The publishable (anon) key — public by design, safe in client code. */
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_DgzYeWccVOeEod2pp4Fm6w_JyIxQMia';

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;
/** Server-only. Must never reach the browser bundle. */
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
export const FOUNDER_SETUP_TOKEN = process.env.FOUNDER_SETUP_TOKEN ?? '';

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20;
}

export function hasServiceRoleKey(): boolean {
  return SUPABASE_SERVICE_ROLE_KEY.length > 20;
}
