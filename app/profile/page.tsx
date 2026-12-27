/* ==========================================================================
   REPUBLIC OF XYQELTH — app/profile/page.tsx
   The citizen area: real profile from Supabase, preserved ID card,
   EDIT PROFILE / MY CITIZEN ID / SHARE PROFILE, CHANGE PASSWORD and sign
   out. Guests see the TAKE CITIZENSHIP card; the Founder and
   administrators additionally see the CONTROL ROOM entry.
   ========================================================================== */

import type { Metadata } from 'next';
import Link from 'next/link';
import NationalCrest from '@/components/shared/NationalCrest';
import ProfileClient from '@/components/profile/ProfileClient';
import SetupNotice from '@/components/shared/SetupNotice';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getCurrentCitizen } from '@/lib/auth/session';
import { getLeadership, designationFor } from '@/lib/queries';

export const metadata: Metadata = { title: 'My Profile' };
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <section>
        <div className="page-head">
          <p className="page-label">CITIZEN AREA</p>
          <h1 className="page-title">MY PROFILE</h1>
          <p className="page-desc">Your identity inside the Republic.</p>
        </div>
        <SetupNotice what="Citizen profiles, ID cards and sessions come online once Supabase is configured." />
      </section>
    );
  }

  const citizen = await getCurrentCitizen();

  if (!citizen) {
    return (
      <section>
        <div className="page-head">
          <p className="page-label">CITIZEN AREA</p>
          <h1 className="page-title">MY PROFILE</h1>
          <p className="page-desc">Your identity inside the Republic.</p>
        </div>
        <div className="profile-wrap">
          <div className="card signedout-card">
            <NationalCrest className="welcome-emblem" alt="" />
            <p className="signedout-title">NO CITIZEN SESSION</p>
            <p className="signedout-desc">
              You are viewing the Republic as a guest. Take citizenship to receive your digital
              citizen ID — it takes less than a minute.
            </p>
            <Link href="/join" className="btn btn-primary btn-lg">
              TAKE CITIZENSHIP <span className="arrow">→</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const leadership = await getLeadership();
  const designation = designationFor(citizen, leadership);

  return (
    <section>
      <div className="page-head">
        <p className="page-label">CITIZEN AREA</p>
        <h1 className="page-title">MY PROFILE</h1>
        <p className="page-desc">Your identity inside the Republic.</p>
      </div>
      <ProfileClient
        citizen={{
          id: citizen.id,
          fullName: citizen.fullName,
          username: citizen.username,
          citizenNumber: citizen.citizenNumber,
          role: citizen.role,
          designation,
          email: citizen.email,
          joinedAt: citizen.joinedAt,
          avatarUrl: citizen.avatarUrl,
          bio: citizen.bio,
          xUsername: citizen.xUsername,
          instaUsername: citizen.instaUsername,
        }}
      />
    </section>
  );
}
