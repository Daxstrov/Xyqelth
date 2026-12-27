/* ==========================================================================
   REPUBLIC OF XYQELTH — app/profile/password/page.tsx (CHANGE PASSWORD)
   A dedicated full page for the password change: current password, new
   password, confirm password — verified inside the database
   (change_citizen_password). Every other device is signed out afterwards.
   ========================================================================== */

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import PasswordChangeClient from '@/components/profile/PasswordChangeClient';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getCurrentCitizen } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Change Password' };
export const dynamic = 'force-dynamic';

export default async function PasswordPage() {
  if (!isSupabaseConfigured()) redirect('/join');
  const citizen = await getCurrentCitizen();
  if (!citizen) redirect('/join');

  return (
    <section>
      <div className="page-head">
        <p className="page-label">SECURITY</p>
        <h1 className="page-title">CHANGE PASSWORD</h1>
        <p className="page-desc">
          Confirm your current password, choose the new one, and repeat it. Every other device is
          signed out afterwards — this one stays signed in.
        </p>
      </div>
      <PasswordChangeClient />
    </section>
  );
}
