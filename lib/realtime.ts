/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/realtime.ts
   Narrow Supabase Realtime subscriptions. Components subscribe on mount,
   get a change callback, and ALWAYS clean up on unmount — no loops, no
   leaked channels.
   ========================================================================== */

'use client';

import { useEffect } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

type ChangeHandler = () => void;

/** Subscribe to inserts/updates on a table with an optional filter. */
export function useSupabaseChange(
  table: string,
  onChange: ChangeHandler,
  options?: { event?: 'INSERT' | 'UPDATE' | '*' }
): void {
  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let cancelled = false;

    try {
      const supabase = createClient();
      channel = supabase
        .channel('xyq-' + table)
        .on(
          'postgres_changes',
          { event: options?.event ?? '*', schema: 'public', table },
          () => onChange()
        )
        .subscribe();
    } catch {
      // Supabase not configured — realtime is optional; stay silent.
    }

    return () => {
      cancelled = true;
      if (channel) {
        void channel.unsubscribe();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, options?.event]);
}
