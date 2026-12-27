/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/access.ts
   Control Room access.

   THE OWNER'S RULE: the chamber opens ONLY for the administration account
   Xyqelth@gmail.com. When that account signs in, it is seated as the
   Founder automatically (database trigger) and the Control Room appears
   for it alone — no other account ever sees it, and every database
   function refuses non-administrators anyway.

   CONTROL_ROOM_ACCESS_MODE ('open' | 'restricted') still matters only for
   the un-configured preview state: without Supabase credentials the room
   shows a walkthrough banner ('open') or the ACCESS RESTRICTED card
   ('restricted'). Once credentials exist, the email gate is always on.
   ========================================================================== */

export type ControlRoomAccessMode = 'open' | 'restricted';

const MODE_ENV = (process.env.CONTROL_ROOM_ACCESS_MODE ?? '').trim().toLowerCase();

/** The one administration account — seeded in supabase/ALL-IN-ONE.sql too. */
export const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? 'xyqelth@gmail.com')
  .trim()
  .toLowerCase();

export function isAdminEmail(email?: string | null): boolean {
  return !!email && email.trim().toLowerCase() === ADMIN_EMAIL;
}

/** Current preview mode — 'open' keeps the un-configured walkthrough. */
export const CONTROL_ROOM_ACCESS_MODE: ControlRoomAccessMode =
  MODE_ENV === 'restricted' ? 'restricted' : 'open';

export function isControlRoomOpen(): boolean {
  return CONTROL_ROOM_ACCESS_MODE === 'open';
}
