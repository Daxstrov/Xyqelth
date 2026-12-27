/* ==========================================================================
   REPUBLIC OF XYQELTH — app/page.tsx (HOME)
   The national front page: hero with guest-only actions, the live national
   statistics and THE NATIONAL REGISTER — the tappable doorway to the full
   permanent leadership record (/history). Statistics are fetched live from
   Supabase — never hardcoded.
   ========================================================================== */

import Link from 'next/link';
import NationalFooter from '@/components/layout/NationalFooter';
import SetupNotice from '@/components/shared/SetupNotice';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getCurrentCitizen } from '@/lib/auth/session';
import { getNationalStats, getLeadershipHistory } from '@/lib/queries';
import { formatNumber, fmtDate } from '@/lib/format';
import type { NationalStats } from '@/types/announcement';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  /* A citizen who already holds citizenship sees no hero actions at all —
     the Republic is theirs. TAKE CITIZENSHIP is for guests only. */
  const citizen = configured ? await getCurrentCitizen() : null;

  let stats: NationalStats | null = null;
  let register: Awaited<ReturnType<typeof getLeadershipHistory>> = [];
  let dbError: string | null = null;

  if (configured) {
    try {
      [stats, register] = await Promise.all([getNationalStats(), getLeadershipHistory(3)]);
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Database unavailable';
    }
  }

  return (
    <section>
      <div className="hero">
        <p className="hero-label">A NEW DIGITAL NATION</p>
        <h1 className="hero-title">WELCOME TO XYQELTH.</h1>
        <p className="hero-desc">A republic built on power, unity and identity.</p>
        {!citizen && (
          <div className="hero-actions">
            <Link href="/join" className="btn btn-primary btn-lg">
              TAKE CITIZENSHIP <span className="arrow">→</span>
            </Link>
            <Link href="/government" className="btn btn-ghost btn-lg">
              EXPLORE THE REPUBLIC
            </Link>
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">NATIONAL STATISTICS</p>
          <h2 className="section-title">The Republic in numbers</h2>
        </div>
        {!configured || !stats ? (
          <SetupNotice what="Live citizen, election and vote counts appear here once Supabase is connected." />
        ) : (
          <div className="stats-grid">
            <div className="stat-card card">
              <p className="stat-number">{formatNumber(stats.citizens)}</p>
              <p className="stat-name">TOTAL CITIZENS</p>
              <p className="stat-desc">Registered citizens of the Republic</p>
            </div>
            <div className="stat-card card">
              <p className="stat-number">{formatNumber(stats.activeElections)}</p>
              <p className="stat-name">ACTIVE ELECTIONS</p>
              <p className="stat-desc">Open national votes in progress</p>
            </div>
          </div>
        )}
        {dbError && <p className="form-feedback is-error" style={{ marginTop: 12 }}>Database error: {dbError}</p>}
      </div>

      <div className="section">
        <div className="section-head">
          <p className="section-label">THE NATIONAL REGISTER</p>
          <h2 className="section-title">Leadership of the Republic</h2>
        </div>
        {!configured ? (
          <SetupNotice what="The permanent leadership record appears here once Supabase is connected." />
        ) : (
          <Link href="/history" className="card register-card" aria-label="Open the National Register — the full leadership record">
            <p className="register-desc">
              Every seat of power, every leader — elected or appointed — permanently recorded
              for every citizen to read. Nothing is ever rewritten or removed.
            </p>
            {register.length > 0 ? (
              <div className="register-preview">
                {register.map((h) => (
                  <div key={h.id} className="register-row">
                    <span className="register-office">{h.newRole}</span>
                    <span className="register-person">
                      {h.citizenName ? h.citizenName : 'The seat record'}
                    </span>
                    <span className="register-date">{fmtDate(h.startedAt)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="register-empty">
                The record begins with the Republic itself — the first seats are being written.
              </p>
            )}
            <span className="register-open">OPEN THE FULL RECORD <span className="arrow">→</span></span>
          </Link>
        )}
      </div>

      <NationalFooter />
    </section>
  );
}
