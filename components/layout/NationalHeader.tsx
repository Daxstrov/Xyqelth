/* ==========================================================================
   REPUBLIC OF XYQELTH — components/layout/NationalHeader.tsx
   The floating glass header: brand + the national notices bell. Nothing
   else — MY PROFILE lives in the dock, the Control Room is reached from
   the profile page. The header stays identical for guests and citizens.
   ========================================================================== */

import Link from 'next/link';
import NationalCrest from '@/components/shared/NationalCrest';
import NotificationBell from '@/components/shared/NotificationBell';

export default function NationalHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Republic of Xyqelth — Home">
        <NationalCrest className="brand-emblem" alt="" />
        <span className="brand-name">REPUBLIC OF XYQELTH</span>
      </Link>
      <div className="header-actions">
        <NotificationBell />
      </div>
    </header>
  );
}
