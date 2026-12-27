/* ==========================================================================
   REPUBLIC OF XYQELTH — app/actions/auth.ts
   APNA AUTH — Supabase Auth (GoTrue) ka koi hissa nahi. Registration
   HAMARI citizens table me DIRECT insert hota hai (register_citizen):
   password bcrypt se hash hokar citizens.password_hash me save hota hai,
   session hamari sessions table me banta hai aur 'xyq-session' httpOnly
   cookie me jaata hai. Na koi email jaata hai, na verification, na koi
   rate limit. Login email + password check database ke andar karta hai —
   na mile to sirf "Invalid email or password."
   ========================================================================== */

'use server';

import { createServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { validateRegistration, validateEmail, validatePassword } from '@/lib/validations';
import { setSession, signOut as revokeAndClearSession } from '@/lib/auth/session';
import { rpcCall } from '@/lib/rpc';
import { revalidatePath } from 'next/cache';

/** Flush the client router cache after the session cookie changes — stale
    guest prefetches (e.g. /profile → redirect to /join) would otherwise be
    served right after login and bounce the citizen back to Take Citizenship. */
function refreshNationalShell(): void {
  revalidatePath('/', 'layout');
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  needsSetup?: boolean;
}

export interface SignUpInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  /** The Terms & Conditions checkbox — citizenship is a signed agreement. */
  acceptedTerms: boolean;
  /** The registrant's IANA timezone (their country's clock), captured client-side. */
  timezone?: string;
}

function translateAuthError(message: string): string {
  if (/USERNAME_TAKEN/i.test(message)) return 'This username is already taken in the registry.';
  if (/EMAIL_TAKEN/i.test(message)) return 'An account with this email already exists. Try logging in.';
  if (/EMAIL_RESERVED/i.test(message)) return 'This email is reserved for the administration of the Republic.';
  if (/USERNAME_INVALID/i.test(message)) return 'Username must be 3–20 characters: lowercase letters, numbers or underscore.';
  if (/EMAIL_INVALID/i.test(message)) return 'Enter a valid email address.';
  if (/PASSWORD_INVALID/i.test(message)) return 'Password must be 8–72 characters.';
  if (/NAME_INVALID/i.test(message)) return 'Enter your full name (2–60 characters).';
  if (/TERMS_REQUIRED/i.test(message)) return 'Accept the Terms & Conditions to take citizenship.';
  if (/INVALID_LOGIN/i.test(message)) return 'Invalid email or password.';
  if (/national_activity/i.test(message)) {
    return 'The signup function in the database is outdated. Paste the SQL fix shared in the chat into the Supabase SQL Editor, press RUN, then try again.';
  }
  if (/Could not find the table/i.test(message)) {
    return 'The database is missing its tables. Run XYQELTH-FULL-SETUP.sql, then paste the SQL fix shared in the chat, in the Supabase SQL Editor.';
  }
  return message;
}

export async function signUpAction(input: SignUpInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }

  if (!input.acceptedTerms) {
    return { ok: false, error: 'Accept the Terms & Conditions to take citizenship.' };
  }

  const errors = validateRegistration(input);
  if (Object.keys(errors).length) {
    return { ok: false, error: Object.values(errors)[0] };
  }

  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();

  const supabase = await createServerClient();

  // Direct save: citizen row + bcrypt password hash + session, all inside
  // the security-definer register_citizen function. No email is sent and
  // nothing needs confirming — the account is usable immediately.
  const { data, error } = await rpcCall<{ token: string }>(supabase, 'register_citizen', {
    p_full_name: input.fullName.trim(),
    p_username: username,
    p_email: email,
    p_password: input.password,
    p_timezone: input.timezone ?? 'UTC',
    p_terms_version: '1.0',
  });
  if (error) return { ok: false, error: translateAuthError(error.message) };

  const token = (data as { token?: string } | null)?.token;
  if (!token) return { ok: false, error: 'Registration could not create a session. Try again.' };
  await setSession(token);
  refreshNationalShell();

  return { ok: true };
}

export interface SignInInput {
  email: string;
  password: string;
}

export async function signInAction(input: SignInInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }

  const emailCheck = validateEmail(input.email);
  if (!emailCheck.ok) return { ok: false, error: emailCheck.error };
  const passCheck = validatePassword(input.password);
  if (!passCheck.ok) return { ok: false, error: 'Enter your password.' };

  const supabase = await createServerClient();
  const { data, error } = await rpcCall<{ token: string }>(supabase, 'login_citizen', {
    p_email: input.email.trim().toLowerCase(),
    p_password: input.password,
  });
  if (error) return { ok: false, error: translateAuthError(error.message) };

  const token = (data as { token?: string } | null)?.token;
  if (!token) return { ok: false, error: 'Invalid email or password.' };
  await setSession(token);
  refreshNationalShell();

  return { ok: true };
}

export async function signOutAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: true };
  const result = await revokeAndClearSession();
  refreshNationalShell();
  if (result.error) return { ok: false, error: result.error };
  return { ok: true };
}
