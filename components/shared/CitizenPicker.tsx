/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/CitizenPicker.tsx
   The appointment picker: replaces the bare native <select> (which every
   browser paints as a plain white OS dropdown) with a themed, searchable
   citizen list. Search by name, @username or citizen number, tap to
   choose; the VACANT row clears the seat. Used by the Control Room for
   leadership offices and ministry ministers.
   ========================================================================== */

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import CitizenAvatar from './CitizenAvatar';
import type { PublicCitizen } from '@/types/citizen';

const SearchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="15" height="15" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const ChevronIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const DashIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="14" height="14" aria-hidden="true">
    <path d="M6 12h12" />
  </svg>
);

const CheckIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14" aria-hidden="true">
    <path d="M5 13l4 4 10-10" />
  </svg>
);

const MAX_ROWS = 30;

export default function CitizenPicker({
  citizens,
  value,
  onSelect,
  ariaLabel,
  disabled = false,
}: {
  citizens: PublicCitizen[];
  /** Currently seated / drafted citizen id — null means vacant. */
  value: string | null;
  onSelect: (citizenId: string | null) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const selected = citizens.find((c) => c.id === value) ?? null;

  /* Close on an outside tap or Escape. */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  /* Focus the search field as the panel opens. */
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 40);
  }, [open]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return citizens.slice(0, MAX_ROWS);
    const filtered = citizens.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        String(c.citizenNumber) === q
    );
    return filtered.slice(0, MAX_ROWS);
  }, [citizens, query]);

  const choose = (id: string | null) => {
    onSelect(id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="citizen-picker" ref={wrapRef}>
      <button
        type="button"
        className={'picker-trigger' + (open ? ' is-open' : '')}
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
      >
        {selected ? (
          <>
            <CitizenAvatar avatarUrl={selected.avatarUrl} username={selected.username} className="picker-avatar" alt="" />
            <span className="picker-picked">
              <span className="picker-picked-name">{selected.fullName}</span>
              <span className="picker-picked-sub">@{selected.username} · Nº {selected.citizenNumber}</span>
            </span>
          </>
        ) : (
          <>
            <span className="picker-dash">{DashIcon}</span>
            <span className="picker-picked">
              <span className="picker-picked-name is-vacant">VACANT</span>
              <span className="picker-picked-sub">Tap to choose a citizen</span>
            </span>
          </>
        )}
        <span className="picker-chevron">{ChevronIcon}</span>
      </button>

      {open && (
        <div className="picker-panel" role="listbox" aria-label={ariaLabel}>
          <div className="picker-search">
            {SearchIcon}
            <input
              ref={searchRef}
              type="search"
              placeholder="Search name or @username"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search citizens"
            />
          </div>

          <div className="picker-list">
            <button
              type="button"
              className={'picker-row' + (value === null ? ' is-selected' : '')}
              onClick={() => choose(null)}
            >
              <span className="picker-row-dash">{DashIcon}</span>
              <span className="picker-who">
                <span className="picker-name">VACANT</span>
                <span className="picker-sub">Leave this seat unassigned</span>
              </span>
              {value === null && <span className="picker-check">{CheckIcon}</span>}
            </button>

            {matches.map((c) => (
              <button
                type="button"
                key={c.id}
                className={'picker-row' + (c.id === value ? ' is-selected' : '')}
                onClick={() => choose(c.id)}
              >
                <CitizenAvatar avatarUrl={c.avatarUrl} username={c.username} className="picker-avatar" alt="" />
                <span className="picker-who">
                  <span className="picker-name">{c.fullName}</span>
                  <span className="picker-sub">@{c.username} · Nº {c.citizenNumber}</span>
                </span>
                {c.id === value && <span className="picker-check">{CheckIcon}</span>}
              </button>
            ))}

            {matches.length === 0 && (
              <p className="picker-empty">No citizen matches “{query.trim()}”.</p>
            )}
            {!query.trim() && citizens.length > MAX_ROWS && (
              <p className="picker-empty">Showing first {MAX_ROWS} — type to search all {citizens.length} citizens.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
