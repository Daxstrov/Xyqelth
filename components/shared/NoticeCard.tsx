/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/NoticeCard.tsx
   The national notice card. There is no per-citizen read-state — every
   citizen sees the same official record.
   ========================================================================== */

import { fmtDate } from '@/lib/format';
import type { Notice } from '@/types/announcement';

const NoticeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
    <path d="M3 11 18.5 5.5v9L3 9.5Z" transform="translate(0 2)" />
    <path d="M6.5 13.5V18a1.5 1.5 0 0 0 3 0v-3.6" />
    <path d="M20.5 9.8a2.2 2.2 0 0 1 0 4.4" />
  </svg>
);

export default function NoticeCard({ notice }: { notice: Notice }) {
  return (
    <article className="card notice-card" data-notice-id={notice.id}>
      <div className="notice-top">
        <span className="notice-icon" aria-hidden="true">
          {NoticeIcon}
        </span>
        <h3 className="notice-title">{notice.title}</h3>
      </div>
      <p className="notice-body">{notice.message}</p>
      <div className="notice-meta">
        <span className="notice-date">{fmtDate(notice.createdAt)}</span>
        <span className="notice-author">
          {notice.authorName || 'Founding Chamber'} · {notice.authorRole || 'Office of the Republic'}
        </span>
      </div>
    </article>
  );
}
