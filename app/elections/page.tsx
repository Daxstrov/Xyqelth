/* ==========================================================================
   REPUBLIC OF XYQELTH — app/elections/page.tsx
   National elections: live countdowns, candidate cards with real vote
   totals, one-citizen-one-vote ballots, nominations and past results.
   All rules are enforced by database functions — the UI only reflects them.
   ========================================================================== */

import type { Metadata } from 'next';
import ElectionsClient from '@/components/elections/ElectionsClient';
import SetupNotice from '@/components/shared/SetupNotice';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getElectionsData, getLeadership, designationFor } from '@/lib/queries';
import { getCurrentCitizen } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Elections' };
export const dynamic = 'force-dynamic';

export default async function ElectionsPage() {
  const configured = isSupabaseConfigured();

  let data: Awaited<ReturnType<typeof getElectionsData>> | null = null;
  let signedIn = false;
  let dbError: string | null = null;

  if (configured) {
    try {
      const citizen = await getCurrentCitizen();
      signedIn = Boolean(citizen);
      data = await getElectionsData();
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database unavailable';
    }
  }

  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE BALLOT</p>
        <h1 className="page-title">NATIONAL ELECTIONS</h1>
        <p className="page-desc">The future of the Republic.</p>
      </div>

      <div className="section" id="active-elections">
        <div className="section-head">
          <p className="section-label">ACTIVE ELECTION</p>
        </div>
        {!configured || !data ? (
          <SetupNotice what="Live elections, candidacies and ballots appear here once Supabase is connected." />
        ) : (
          <ElectionsClient
            elections={[...data.upcoming, ...data.active]}
            past={data.past}
            myVotes={data.myVotes}
            myCandidateIds={[...data.myCandidateIds]}
            signedIn={signedIn}
          />
        )}
        {dbError && <p className="form-feedback is-error" style={{ marginTop: 12 }}>Database error: {dbError}</p>}
      </div>
    </section>
  );
}
