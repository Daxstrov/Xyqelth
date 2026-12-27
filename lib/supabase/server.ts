/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/supabase/server.ts
   Server-side Supabase clients (APNA AUTH — no Supabase Auth):
   - createServerClient(): plain anon-key client that automatically attaches
     the 'x-xyq-session' header from our own session cookie. Every RPC and
     table call it makes therefore carries the citizen's identity, which the
     database resolves via current_setting('request.headers').
   - createServiceClient(): SUPABASE_SERVICE_ROLE_KEY, server-only, bypasses
     RLS. Used exclusively by the one-time founder setup endpoint.
   ========================================================================== */

import { createClient as createJsClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, hasServiceRoleKey, isSupabaseConfigured } from './config';
import type { Database } from '@/types/database';

/** Our own session cookie — a random token whose SHA-256 lives in sessions. */
export const SESSION_COOKIE = 'xyq-session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function createServerClient() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured.');
  }
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

  return createJsClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: sessionToken
      ? { headers: { 'x-xyq-session': sessionToken } }
      : undefined,
  });
}

/** Service-role client — NEVER import from client components. */
export function createServiceClient() {
  if (!hasServiceRoleKey()) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.');
  }
  return createJsClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
