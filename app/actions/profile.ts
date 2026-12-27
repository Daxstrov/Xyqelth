/* ==========================================================================
   REPUBLIC OF XYQELTH — app/actions/profile.ts
   Editable profile fields only. Citizen number, role, appointments and
   votes are structurally impossible to change from here: the database
   grants do not include those columns for authenticated users.
   ========================================================================== */

'use server';

import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { validateFullName, validateUsername, validatePassword } from '@/lib/validations';
import { getCurrentCitizen } from '@/lib/auth/session';
import { rpcCall } from '@/lib/rpc';
import type { ActionResult } from './auth';

export interface ProfileUpdateInput {
  fullName: string;
  username: string;
  avatarUrl: string;
  bio: string;
  xUsername: string;
  instaUsername: string;
}

export async function updateProfileAction(input: ProfileUpdateInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }

  const nameCheck = validateFullName(input.fullName);
  if (!nameCheck.ok) return { ok: false, error: nameCheck.error };
  const usernameCheck = validateUsername(input.username.trim().toLowerCase());
  if (!usernameCheck.ok) return { ok: false, error: usernameCheck.error };

  const avatar = input.avatarUrl.trim();
  /* Local /api/avatar URLs (the → button) and external https URLs both ok. */
  if (avatar && !(/^https?:\/\//i.test(avatar) || avatar.startsWith('/api/avatar?'))) {
    return { ok: false, error: 'Avatar must be an https:// URL (or empty for the default DiceBear avatar).' };
  }
  const bio = (input.bio ?? '').trim();
  if (bio.length > 15) {
    return { ok: false, error: 'Bio must be 15 characters or fewer.' };
  }

  const supabase = await createServerClient();
  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'You must be signed in to edit your profile.' };

  const { error } = await supabase
    .from('citizens')
    .update({
      full_name: input.fullName.trim(),
      username: input.username.trim().toLowerCase(),
      avatar_url: avatar || null,
      bio: bio || null,
      x_username: input.xUsername.trim() || null,
      insta_username: input.instaUsername.trim() || null,
    })
    .eq('id', citizen.id);

  if (error) {
    if (error.code === '23505' || /duplicate key|unique/i.test(error.message)) {
      return { ok: false, error: 'This username is already taken in the registry.' };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath('/profile');
  revalidatePath('/citizens');
  return { ok: true };
}

/* ── CHANGE PASSWORD ──────────────────────────────────────────────────────
   Current password + new password + confirm, verified inside the database
   (change_password): the old password must match the stored bcrypt hash,
   the new one is hashed with a fresh salt, and every OTHER session (other
   devices/browsers) is revoked — this device stays signed in. */

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function translatePasswordError(message: string): string {
  if (/OLD_PASSWORD_WRONG/i.test(message)) return 'Your current password is incorrect.';
  if (/PASSWORD_INVALID/i.test(message)) return 'The new password must be 8–72 characters.';
  if (/NOT_AUTHENTICATED/i.test(message)) return 'Your session has expired. Sign in and try again.';
  return message;
}

export async function changePasswordAction(input: PasswordChangeInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, needsSetup: true, error: 'Supabase is not configured yet.' };
  }

  const citizen = await getCurrentCitizen();
  if (!citizen) return { ok: false, error: 'You must be signed in to change your password.' };

  const passCheck = validatePassword(input.newPassword);
  if (!passCheck.ok) return { ok: false, error: passCheck.error };

  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: 'The new passwords do not match.' };
  }
  if (input.newPassword === input.currentPassword) {
    return { ok: false, error: 'The new password must be different from the current one.' };
  }

  const supabase = await createServerClient();
  const { error } = await rpcCall<string>(supabase, 'change_password', {
    p_old_password: input.currentPassword,
    p_new_password: input.newPassword,
  });
  if (error) return { ok: false, error: translatePasswordError(error.message) };

  return { ok: true };
}
