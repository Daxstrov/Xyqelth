/* ==========================================================================
   REPUBLIC OF XYQELTH — app/government/page.tsx
   The preserved sections: SUPREME AUTHORITY (the National Convener),
   NATIONAL ADMINISTRATION (Chancellor + four National Directors) and
   FIND A CITIZEN (search-first, never a full list). All appointments
   come from the database.
   ========================================================================== */

import type { Metadata } from 'next';
import NationalCrest from '@/components/shared/NationalCrest';
import LeadershipCard from '@/components/shared/LeadershipCard';
import CitizenAvatar from '@/components/shared/CitizenAvatar';
import SetupNotice from '@/components/shared/SetupNotice';
import FindCitizen from '@/components/government/FindCitizen';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getLeadership } from '@/lib/queries';
import { getSessionContext } from '@/lib/permissions';

export const metadata: Metadata = { title: 'Government' };
export const dynamic = 'force-dynamic';

export default async function GovernmentPage() {
  const configured = isSupabaseConfigured();

  let leadership: Awaited<ReturnType<typeof getLeadership>> | null = null;
  let dbError: string | null = null;
  /* Only the National Convener sees the inline NOMINATE panel on vacant
     seats — the database RPC re-checks the authority anyway. */
  let canAppoint = false;

  if (configured) {
    try {
      leadership = await getLeadership();
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database unavailable';
    }
    try {
      const session = await getSessionContext();
      canAppoint = session.isFounder;
    } catch {
      canAppoint = false;
    }
  }

  const convener = leadership?.nationalConvener ?? null;

  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE STATE</p>
        <h1 className="page-title">GOVERNMENT OF THE REPUBLIC</h1>
        <p className="page-desc">The institutions and leadership of Xyqelth.</p>
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">SECTION 1 · SUPREME AUTHORITY</p>
        </div>
        {!configured ? (
          <SetupNotice what="The National Convener's seat is shown here once Supabase is connected." />
        ) : convener ? (
          <div className="card founder-card">
            <NationalCrest className="founder-watermark" alt="" />
            <p className="founder-role">SUPREME AUTHORITY · NATIONAL CONVENER</p>
            <div className="founder-row">
              <CitizenAvatar
                avatarUrl={convener.avatarUrl}
                username={convener.username}
                className="founder-avatar"
                alt={'Avatar of ' + convener.fullName}
              />
              <div style={{ minWidth: 0 }}>
                <p className="founder-name">{convener.fullName}</p>
                <p className="founder-username">@{convener.username}</p>
              </div>
            </div>
            <p className="founder-desc">
              The National Convener is the supreme authority of the Republic of Xyqelth — the
              final decision-maker on all national matters, and the only office that appoints
              the Chancellor, the National Directors and the administrators of the Republic.
            </p>
          </div>
        ) : (
          <div className="card founder-card founder-empty">
            <NationalCrest className="founder-watermark" alt="" />
            <NationalCrest className="founder-empty-emblem" alt="" />
            <p className="founder-empty-title">THE FOUNDING CHAMBER</p>
            <p className="founder-empty-sub">Awaiting its first appointment.</p>
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">SECTION 2 · NATIONAL ADMINISTRATION</p>
        </div>
        <div className="gov-leaders">
          <LeadershipCard
            canAppoint={canAppoint}
            card={{ roleLabel: 'CHANCELLOR', office: 'chancellor', citizen: leadership?.chancellor ?? null }}
          />
          <LeadershipCard
            canAppoint={canAppoint}
            card={{ roleLabel: 'DIRECTOR OF NATIONAL STRATEGY', office: 'director-strategy', citizen: leadership?.directors['Director of National Strategy'] ?? null }}
          />
          <LeadershipCard
            canAppoint={canAppoint}
            card={{ roleLabel: 'DIRECTOR OF AI & DIGITAL DEVELOPMENT', office: 'director-ai', citizen: leadership?.directors['Director of AI & Digital Development'] ?? null }}
          />
          <LeadershipCard
            canAppoint={canAppoint}
            card={{ roleLabel: 'DIRECTOR OF NATIONAL FINANCE', office: 'director-finance', citizen: leadership?.directors['Director of National Finance'] ?? null }}
          />
          <LeadershipCard
            canAppoint={canAppoint}
            card={{ roleLabel: 'DIRECTOR OF NATIONAL DIGITAL SECURITY', office: 'director-security', citizen: leadership?.directors['Director of National Digital Security'] ?? null }}
          />
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">SECTION 3 · FIND A CITIZEN</p>
        </div>
        <FindCitizen />
      </div>

      {dbError && <p className="form-feedback is-error" style={{ marginTop: 12 }}>Database error: {dbError}</p>}
    </section>
  );
}
