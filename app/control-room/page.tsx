/* ==========================================================================
   REPUBLIC OF XYQELTH — app/control-room/page.tsx
   Secure administration, locked by constitutional role:

   The chamber answers only to accounts whose database role is Founder or
   Administrator — the Founder account (Xyqelth@gmail.com) is seated
   automatically at registration/login, administrators are granted only by
   the Founder. Guests and ordinary citizens see only ACCESS RESTRICTED,
   and every database function re-checks the role server-side anyway, so
   neither layer alone is the security. The header and the profile page
   show the CONTROL ROOM entry only to these same roles.
   ========================================================================== */

import type { Metadata } from 'next';
import Link from 'next/link';
import ControlRoomClient from '@/components/control-room/ControlRoomClient';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { ADMIN_EMAIL } from '@/lib/access';
import { getCurrentCitizen } from '@/lib/auth/session';
import { getSessionContext } from '@/lib/permissions';
import {
  getNationalStats,
  getLeadership,
  getMinistries,
  getElectionsData,
  getPublishedAnnouncements,
  getLeadershipHistory,
} from '@/lib/queries';
import { supabaseAdminFetchAll } from '@/lib/admin-data';
import type { MinistryView, HistoryRow } from '@/lib/queries';
import type { PublicCitizen } from '@/types/citizen';
import type { ElectionWithResults } from '@/types/election';
import type { Notice } from '@/types/announcement';

export const metadata: Metadata = { title: 'Control Room' };
export const dynamic = 'force-dynamic';

function RestrictedCard({ note, cta }: { note: string; cta: 'signin' | null }) {
  return (
    <div className="card restricted-card">
      <p className="restricted-title">ACCESS RESTRICTED</p>
      <p className="restricted-desc">{note}</p>
      {cta === 'signin' && (
        <Link href="/join" className="btn btn-primary">
          SIGN IN AS ADMINISTRATION <span className="arrow">→</span>
        </Link>
      )}
    </div>
  );
}

function PageHead() {
  return (
    <div className="page-head">
      <p className="page-label">
        <span className="pill pill-danger">FOUNDER ACCESS</span>
      </p>
      <h1 className="page-title">CONTROL ROOM</h1>
      <p className="page-desc">
        Direct administration of the Republic. Every action is validated server-side and recorded
        in the national register.
      </p>
    </div>
  );
}

export default async function ControlRoomPage() {
  /* ── No credentials yet — the chamber stays sealed ────────────────────── */
  if (!isSupabaseConfigured()) {
    return (
      <section>
        <PageHead />
        <RestrictedCard note="This chamber is reserved for authorised administration." cta={null} />
      </section>
    );
  }

  /* ── Configured: constitutional role decides ──────────────────────────── */
  const citizen = await getCurrentCitizen();

  if (!citizen) {
    return (
      <section>
        <PageHead />
        <RestrictedCard
          note={
            'This chamber is reserved for authorised administration. Sign in with the administration account (' +
            ADMIN_EMAIL + ') to enter.'
          }
          cta="signin"
        />
      </section>
    );
  }

  const context = await getSessionContext();

  if (!context.isAdmin) {
    return (
      <section>
        <PageHead />
        <RestrictedCard
          note="This chamber is reserved for the Founder and administrators of the Republic. Your citizen account does not carry administration privileges."
          cta={null}
        />
      </section>
    );
  }

  return <Room context={context} />;
}

/* ── The real room — full live data for authorised administration ─────── */
async function Room({
  context,
}: {
  context: Awaited<ReturnType<typeof getSessionContext>>;
}) {
  const [stats, leadership, ministries, electionsData, announcements, history] = await Promise.all([
    getNationalStats(),
    getLeadership(),
    getMinistries(),
    getElectionsData(),
    getPublishedAnnouncements(50),
    getLeadershipHistory(40),
  ]);

  // Administrators manage the citizen registry through the server — this
  // helper lists active citizens for appointment selects and management.
  const citizens: PublicCitizen[] = await supabaseAdminFetchAll();

  const allElections: ElectionWithResults[] = [
    ...electionsData.upcoming,
    ...electionsData.active,
    ...electionsData.past,
    /* Cancelled elections stay manageable here (delete/re-open) — the
       public elections page never receives this bucket. */
    ...electionsData.cancelled,
  ];

  const notices: Notice[] = announcements;
  const historyRows: HistoryRow[] = history;
  const ministryViews: MinistryView[] = ministries;

  return (
    <section>
      <PageHead />
      <ControlRoomClient
        isFounder={context.isFounder}
        myCitizenId={context.citizenId ?? ''}
        stats={stats}
        citizens={citizens}
        officeHolders={{
          chancellor: leadership.chancellor?.id ?? null,
          'director-strategy': leadership.directors['Director of National Strategy']?.id ?? null,
          'director-ai': leadership.directors['Director of AI & Digital Development']?.id ?? null,
          'director-finance': leadership.directors['Director of National Finance']?.id ?? null,
          'director-security': leadership.directors['Director of National Digital Security']?.id ?? null,
        }}
        ministries={ministryViews}
        elections={allElections}
        announcements={notices}
        history={historyRows}
      />
    </section>
  );
}
