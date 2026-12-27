/* ==========================================================================
   REPUBLIC OF XYQELTH — app/history/page.tsx (THE NATIONAL REGISTER)
   The complete, permanent leadership record of the Republic. Opened from
   the home page's register section: the seats held right now on top, the
   full written record below — every appointment, every election, every
   successor, with dates. Old entries keep their original titles forever;
   this is a record, not a scoreboard.
   ========================================================================== */

import type { Metadata } from 'next';
import Link from 'next/link';
import SetupNotice from '@/components/shared/SetupNotice';
import LeadershipCard from '@/components/shared/LeadershipCard';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getLeadership, getLeadershipHistory } from '@/lib/queries';
import { fmtDate } from '@/lib/format';

export const metadata: Metadata = { title: 'The National Register' };
export const dynamic = 'force-dynamic';

const SEAT_CHIP: Record<string, string> = {
  appointment: 'APPOINTED',
  election: 'ELECTED',
  setup: 'FOUNDING',
};

export default async function HistoryPage() {
  const configured = isSupabaseConfigured();

  let leadership: Awaited<ReturnType<typeof getLeadership>> | null = null;
  let record: Awaited<ReturnType<typeof getLeadershipHistory>> = [];
  let dbError: string | null = null;

  if (configured) {
    try {
      [leadership, record] = await Promise.all([getLeadership(), getLeadershipHistory(300)]);
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database unavailable';
    }
  }

  const currentSeats = leadership
    ? [
        { roleLabel: 'NATIONAL CONVENER', office: 'chancellor' as const, citizen: leadership.nationalConvener, note: 'Supreme authority — permanent seat' },
        { roleLabel: 'CHANCELLOR', office: 'chancellor' as const, citizen: leadership.chancellor, note: 'Head of national administration' },
        { roleLabel: 'DIRECTOR OF NATIONAL STRATEGY', office: 'director-strategy' as const, citizen: leadership.directors['Director of National Strategy'] ?? null, note: 'Long-term planning and development' },
        { roleLabel: 'DIRECTOR OF AI & DIGITAL DEVELOPMENT', office: 'director-ai' as const, citizen: leadership.directors['Director of AI & Digital Development'] ?? null, note: 'AI, technology and digital systems' },
        { roleLabel: 'DIRECTOR OF NATIONAL FINANCE', office: 'director-finance' as const, citizen: leadership.directors['Director of National Finance'] ?? null, note: 'National budget, treasury and finance' },
        { roleLabel: 'DIRECTOR OF NATIONAL DIGITAL SECURITY', office: 'director-security' as const, citizen: leadership.directors['Director of National Digital Security'] ?? null, note: 'Cybersecurity and data protection' },
      ]
    : [];

  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE STATE</p>
        <h1 className="page-title">THE NATIONAL REGISTER</h1>
        <p className="page-desc">
          The permanent leadership record of the Republic of Xyqelth. Every seat of power is
          written here — who holds it now, who held it before, and how they came to hold it.
          Entries are never rewritten or removed, so the record always tells the full story.
        </p>
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">PART I · THE SEATS TODAY</p>
          <h2 className="section-title">Who holds power right now</h2>
        </div>
        {!configured ? (
          <SetupNotice what="The current seats appear here once Supabase is connected." />
        ) : (
          <>
            <p className="register-hint">
              Tap any seated leader to open their citizen card — name, username, X and Instagram.
            </p>
            <div className="gov-leaders">
              {currentSeats.map((seat) => (
                <div key={seat.roleLabel} className="seat-wrap">
                  <LeadershipCard card={{ roleLabel: seat.roleLabel, office: seat.office, citizen: seat.citizen }} />
                  <p className="seat-note">{seat.note}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">PART II · THE FULL RECORD</p>
          <h2 className="section-title">Every entry, newest first</h2>
        </div>
        {!configured ? (
          <SetupNotice what="The written record appears here once Supabase is connected." />
        ) : record.length === 0 ? (
          <p className="no-results no-results-hint">
            The record is waiting for its first entries. When the Convener appoints the
            Chancellor and the Directors — or the Republic holds its first election — every
            seat is written here permanently.
          </p>
        ) : (
          <>
            <p className="register-hint">
              {record.length} {record.length === 1 ? 'entry' : 'entries'} recorded. Each entry
              shows the seat, the citizen who held it, how they took the seat, and the exact
              time they held it.
            </p>
            <ol className="record-list">
              {record.map((h) => (
                <li key={h.id} className="record-entry card">
                  <div className="record-top">
                    <span className="record-seat">{h.newRole}</span>
                    <span className={'record-chip' + (h.endedAt ? '' : ' is-open')}>
                      {h.endedAt ? 'CLOSED' : 'IN OFFICE NOW'}
                    </span>
                  </div>
                  <p className="record-holder">
                    {h.citizenName ? (
                      <>
                        <strong>{h.citizenName}</strong>
                        {h.citizenUsername && <span className="record-username"> · @{h.citizenUsername}</span>}
                      </>
                    ) : (
                      'The register holds this seat without a named citizen.'
                    )}
                  </p>
                  <p className="record-meta">
                    <span className="record-how">{SEAT_CHIP[h.appointmentType] || h.appointmentType.toUpperCase()}</span>
                    {' '}took the seat on {fmtDate(h.startedAt)}
                    {h.endedAt ? ` · held it until ${fmtDate(h.endedAt)}` : ' · holds it still'}
                  </p>
                </li>
              ))}
            </ol>
          </>
        )}
        {dbError && <p className="form-feedback is-error" style={{ marginTop: 12 }}>Database error: {dbError}</p>}
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">THE CONSTITUTION IN ONE LINE</p>
        </div>
        <p className="register-constitution">
          The National Convener is the supreme authority of the Republic and cannot be removed
          through ordinary administration. The Chancellor and the four National Directors hold
          their seats by appointment of the Convener or by national election — and whichever
          way they arrive, the seat they held is written here forever.
        </p>
        <p className="register-backlink">
          <Link href="/government">See the government of the Republic →</Link>
        </p>
      </div>
    </section>
  );
}
