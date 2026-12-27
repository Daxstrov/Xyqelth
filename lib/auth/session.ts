/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/auth/session.ts
   APNA AUTH — server-side session helpers. The session is a random token in
   the 'xyq-session' httpOnly cookie; only its SHA-256 hash lives in the
   sessions table. The citizen record is resolved by the security-definer
   citizen_from_session function — the password_hash column never leaves
   the database. Supabase Auth (GoTrue) has no role here at all.
   ========================================================================== */

import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { createServerClient, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from '@/lib/supabase/server';
import { rpcCall, unwrapSingle } from '@/lib/rpc';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { normalizeAvatarUrl } from '@/lib/format';
import type { OwnCitizen, PublicCitizen } from '@/types/citizen';
import type { ConstitutionalRole } from '@/types/database';

export type CitizenRow = {
  id: string;
  citizen_number: number;
  auth_user_id: string | null;
  full_name: string;
  username: string;
  email: string | null;
  role: ConstitutionalRole;
  title_badge: string | null;
  avatar_url: string | null;
  x_username: string | null;
  insta_username: string | null;
  bio: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export function toPublicCitizen(row: CitizenRow): PublicCitizen {
  return {
    id: row.id,
    citizenNumber: row.citizen_number,
    fullName: row.full_name,
    username: row.username,
    role: row.role,
    /* The National Convener's seat is rendered by roleLabel everywhere —
       a stale badge stored before the constitution was amended must never
       resurface as a public title. */
    titleBadge: row.role === 'Founder' ? null : row.title_badge,
    avatarUrl: normalizeAvatarUrl(row.avatar_url, row.username),
    xUsername: row.x_username,
    instaUsername: row.insta_username,
    bio: row.bio,
    isActive: row.is_active,
    joinedAt: row.created_at,
  };
}

export function toOwnCitizen(row: CitizenRow): OwnCitizen {
  return { ...toPublicCitizen(row), email: row.email, authUserId: row.auth_user_id ?? '' };
}

/* ── Session cookie ─────────────────────────────────────────────────────── */

/**
 * Is THIS request travelling over https? Decided from x-forwarded-proto
 * (normalized by the middleware from the browser's origin) so the cookie
 * works everywhere: localhost/LAN over http (secure=false, sameSite=lax)
 * and https behind any proxy (secure=true, sameSite=none).
 */
async function isHttpsRequest(): Promise<boolean> {
  try {
    const proto = ((await headers()).get('x-forwarded-proto') ?? '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    return proto === 'https';
  } catch {
    return false;
  }
}

/**
 * Cookie attributes that survive EVERY deployment surface of the Republic:
 *  - https (preview proxy, production): SameSite=None + Secure. The preview
 *    renders the app inside a cross-site frame — a `lax` cookie is treated
 *    as third-party there and NEVER sent back, so the citizen would sign in
 *    ("Welcome back"), then appear signed out on the very next page. None
 *    requires Secure, and browsers only deliver it over https.
 *  - plain http (localhost dev): SameSite=Lax — browsers reject None without
 *    Secure, and localhost is same-site anyway.
 */
async function sessionCookieAttributes(maxAge: number) {
  const https = await isHttpsRequest();
  return {
    httpOnly: true,
    sameSite: https ? ('none' as const) : ('lax' as const),
    secure: https,
    path: '/',
    maxAge,
  };
}

/** The raw session token for THIS request (null for guests). */
export async function getSessionToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

/** Store the session token after a successful register/login. */
export async function setSession(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, await sessionCookieAttributes(SESSION_MAX_AGE_SECONDS));
}

/** Drop the session cookie (revoke happens in signOut). */
export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, '', await sessionCookieAttributes(0));
}

/* ── Identity ───────────────────────────────────────────────────────────── */

/** Signed-in citizen (or null). Cached per request. */
export const getCurrentCitizen = cache(async (): Promise<OwnCitizen | null> => {
  if (!isSupabaseConfigured()) return null;
  const token = await getSessionToken();
  if (!token) return null;
  const supabase = await createServerClient();
  const { data } = await rpcCall<CitizenRow>(supabase, 'citizen_from_session', {
    p_token: token,
  });
  const row = unwrapSingle(data);
  if (!row || !row.is_active) return null;
  return toOwnCitizen(row);
});

export async function isAuthenticated(): Promise<boolean> {
  return (await getCurrentCitizen()) !== null;
}

/** Revoke the session server-side and clear the cookie. */
export async function signOut(): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (isSupabaseConfigured() && token) {
    const supabase = await createServerClient();
    const { error } = await rpcCall(supabase, 'revoke_session', { p_token: token });
    if (error) {
      // Still clear the cookie — a dead cookie is as good as a revoked token.
      await clearSessionCookie();
      return { error: error.message };
    }
  }
  await clearSessionCookie();
  return {};
}
