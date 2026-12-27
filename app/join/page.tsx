/* ==========================================================================
   REPUBLIC OF XYQELTH — app/join/page.tsx (TAKE CITIZENSHIP)
   Real registration and login through Supabase Auth. The live citizen
   card preview is preserved — it fills in as you type.
   ========================================================================== */

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import JoinClient from '@/components/join/JoinClient';
import SetupNotice from '@/components/shared/SetupNotice';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getCurrentCitizen } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Take Citizenship' };
export const dynamic = 'force-dynamic';

export default async function JoinPage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const citizen = await getCurrentCitizen();
    if (citizen) redirect('/profile');
  }

  return (
    <section>
      <div className="page-head">
        <p className="page-label">REGISTRATION</p>
        <h1 className="page-title">TAKE CITIZENSHIP</h1>
        <p className="page-desc">Your place in the Republic starts here.</p>
      </div>
      {!configured ? (
        <SetupNotice what="Registration and login require Supabase Auth. Configure the environment variables below to open the gates." />
      ) : (
        <JoinClient />
      )}
    </section>
  );
}
