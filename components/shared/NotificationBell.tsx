/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/NotificationBell.tsx
   The header bell. Shows the dot while published national notices exist;
   links to the full National Notices page (never a dropdown). Updates on
   navigation and on realtime announcement inserts. There is no per-citizen
   read-state anymore — the dot simply means "notices are waiting".
   ========================================================================== */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const BellIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="20" height="20" aria-hidden="true">
    <path d="M6 9.5a6 6 0 1 1 12 0c0 4.6 1.7 5.9 2.2 6.4.3.3.1.9-.4.9H4.2c-.5 0-.7-.6-.4-.9.5-.5 2.2-1.8 2.2-6.4Z" />
    <path d="M10 20a2.15 2.15 0 0 0 4 0" />
  </svg>
);

export default function NotificationBell() {
  const pathname = usePathname();
  const [hasNotices, setHasNotices] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/notice-count', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { count: number };
      setHasNotices(data.count > 0);
    } catch {
      // not configured or offline — the dot simply stays off
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, pathname]);

  // Realtime: a published announcement lights the dot immediately.
  useEffect(() => {
    let channel: import('@supabase/supabase-js').RealtimeChannel | null = null;
    try {
      void (async () => {
        const { createClient } = await import('@/lib/supabase/client');
        const supabase = createClient();
        channel = supabase
          .channel('xyq-bell')
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' }, () => void refresh())
          .subscribe();
      })();
    } catch {
      // Supabase not configured
    }
    return () => {
      if (channel) void channel.unsubscribe();
    };
  }, [refresh]);

  return (
    <Link
      href="/notices"
      className={'icon-btn bell-btn' + (hasNotices ? ' has-unread' : '')}
      aria-label="National notices"
    >
      {BellIcon}
      <span className="bell-dot" aria-hidden="true" />
    </Link>
  );
}
