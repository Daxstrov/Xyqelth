/* ==========================================================================
   REPUBLIC OF XYQELTH — components/government/FindCitizen.tsx
   Search-first citizen lookup for the Government page. Results appear only
   after searching — the full registry is never listed here.
   ========================================================================== */

'use client';

import { useEffect, useRef, useState } from 'react';
import CitizenCard from '@/components/shared/CitizenCard';
import { roleLabel } from '@/lib/format';
import { useToast } from '@/components/shared/ToastNotification';
import type { PublicCitizen } from '@/types/citizen';

const SearchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="18" height="18" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export default function FindCitizen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicCitizen[] | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const term = query.trim();
    if (!term) {
      setResults(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/citizens-search?q=' + encodeURIComponent(term), { cache: 'no-store' });
        if (!res.ok) throw new Error('search failed');
        const data = (await res.json()) as { citizens: PublicCitizen[] };
        setResults(data.citizens);
      } catch {
        toast('Search is unavailable right now.');
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, toast]);

  return (
    <>
      <div className="search-box gov-search">
        {SearchIcon}
        <input
          type="search"
          placeholder="Search by name or @username"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Find a citizen"
        />
      </div>
      <div className="citizen-grid gov-results">
        {query.trim() === '' ? (
          <p className="no-results no-results-hint">
            Type a name or @username above — citizens appear here. The full registry is never listed.
          </p>
        ) : loading ? (
          <p className="no-results">Searching the registry…</p>
        ) : results && results.length > 0 ? (
          results.map((c) => <CitizenCard key={c.id} citizen={c} designation={c.titleBadge ?? roleLabel(c.role)} />)
        ) : results ? (
          <p className="no-results">No citizen found for “{query.trim()}”. Try a different name or @username.</p>
        ) : null}
      </div>
    </>
  );
}
