/* ==========================================================================
   REPUBLIC OF XYQELTH — app/notices/page.tsx (NATIONAL NOTICES)
   The full National Notices page — the bell opens this page, never a
   dropdown. All published announcements, newest first. There is no
   per-citizen read-state: every citizen simply sees the official record.
   ========================================================================== */

import type { Metadata } from 'next';
import Link from 'next/link';
import NoticeCard from '@/components/shared/NoticeCard';
import SetupNotice from '@/components/shared/SetupNotice';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getPublishedAnnouncements } from '@/lib/queries';

export const metadata: Metadata = { title: 'National Notices' };
export const dynamic = 'force-dynamic';

export default async function NoticesPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <section>
        <div className="page-head notices-head">
          <Link href="/" className="back-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15" aria-hidden="true">
              <path d="M19 12H5m0 0 6-6m-6 6 6 6" />
            </svg>
            BACK
          </Link>
          <p className="page-label">OFFICIAL COMMUNICATIONS</p>
          <h1 className="page-title">NATIONAL NOTICES</h1>
          <p className="page-desc">Official announcements and updates from the Republic.</p>
        </div>
        <SetupNotice what="Official announcements appear here once Supabase is connected." />
      </section>
    );
  }

  const notices = await getPublishedAnnouncements();

  return (
    <section>
      <div className="page-head notices-head">
        <Link href="/" className="back-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15" aria-hidden="true">
            <path d="M19 12H5m0 0 6-6m-6 6 6 6" />
          </svg>
          BACK
        </Link>
        <p className="page-label">OFFICIAL COMMUNICATIONS</p>
        <h1 className="page-title">NATIONAL NOTICES</h1>
        <p className="page-desc">Official announcements and updates from the Republic.</p>
        <p className="count-chip">
          {notices.length
            ? notices.length + ' OFFICIAL NOTICE' + (notices.length === 1 ? '' : 'S')
            : 'NO NOTICES YET'}
        </p>
      </div>
      <div className="notice-list">
        {notices.length ? (
          notices.map((n) => <NoticeCard key={n.id} notice={n} />)
        ) : (
          <div className="card notices-empty">
            <span className="notice-icon notices-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="21" height="21" aria-hidden="true">
                <path d="M3 11 18.5 5.5v9L3 9.5Z" transform="translate(0 2)" />
                <path d="M6.5 13.5V18a1.5 1.5 0 0 0 3 0v-3.6" />
                <path d="M20.5 9.8a2.2 2.2 0 0 1 0 4.4" />
              </svg>
            </span>
            <p className="notices-empty-title">NO NATIONAL NOTICES</p>
            <p className="notices-empty-sub">There are no new announcements from the Republic.</p>
          </div>
        )}
      </div>
    </section>
  );
}
