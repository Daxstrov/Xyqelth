/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/LeadershipCard.tsx
   The preserved leader card: office label, holder or POSITION VACANT.
   Tapping a seated leader opens the citizen identity card (modal) with
   the leader's public record. On a vacant seat the National Convener
   gets an inline NOMINATE panel: search the registry, tap a citizen,
   the database confirms the appointment.
   ========================================================================== */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import CitizenAvatar from './CitizenAvatar';
import CitizenModal from './CitizenModal';
import { useToast } from './ToastNotification';
import { appointOfficeAction } from '@/app/actions/admin';
import { officeKeyToRole } from '@/lib/permissions/offices';
import { isModalCloseSuppressed, isNearRecentClose } from '@/lib/modalGuard';
import type { LeaderCardData, PublicCitizen } from '@/types/citizen';

const DashIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="22" height="22" aria-hidden="true">
    <path d="M6 12h12" />
  </svg>
);

const SearchIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="16" height="16" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const UserPlusIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="15" height="15" aria-hidden="true">
    <circle cx="9" cy="8" r="3.4" />
    <path d="M3.5 19.5c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" />
    <path d="M18.5 7.5v5M16 10h5" />
  </svg>
);

export default function LeadershipCard({
  card,
  designation,
  canAppoint = false,
}: {
  card: LeaderCardData;
  designation?: string;
  canAppoint?: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicCitizen[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [appointingId, setAppointingId] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  /* Registry search for the nomination panel — debounced, API-backed. */
  useEffect(() => {
    if (!panelOpen) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const term = query.trim();
    if (!term) {
      setResults(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch('/api/citizens-search?q=' + encodeURIComponent(term), { cache: 'no-store' });
        if (!res.ok) throw new Error('search failed');
        const data = (await res.json()) as { citizens: PublicCitizen[] };
        setResults(data.citizens);
      } catch {
        toast('Search is unavailable right now.');
        setResults(null);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, panelOpen, toast]);

  const closePanel = () => {
    setPanelOpen(false);
    setQuery('');
    setResults(null);
  };

  const appoint = async (citizen: PublicCitizen) => {
    setAppointingId(citizen.id);
    const res = await appointOfficeAction(citizen.id, officeKeyToRole(card.office));
    setAppointingId(null);
    if (res.ok) {
      toast(`${citizen.fullName} appointed as ${card.roleLabel}.`);
      closePanel();
      router.refresh();
    } else {
      toast(res.error ?? 'The appointment could not be completed.');
    }
  };

  if (card.citizen) {
    /* The module-level guard in modalGuard.ts is the ONE source of
       truth: e.detail > 1 kills the second click of a double-click and
       isNearRecentClose kills ANY click landing where the modal was
       just closed (80px / 800ms) — in real browsers fast double-clicks
       get retargeted onto this card and would bounce it back open. */
    const openProfile = (e?: { detail?: number; clientX?: number; clientY?: number }) => {
      if (e && e.detail && e.detail > 1) return;
      if (e && isNearRecentClose(e.clientX || -99999, e.clientY || -99999)) return;
      if (isModalCloseSuppressed()) return;
      setProfileOpen(true);
    };
    const closeProfile = () => {
      setProfileOpen(false); // the Modal shell arms the guard on unmount
    };
    return (
      <div
        className="leader-card card is-tappable"
        onClick={openProfile}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openProfile();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={'Open the citizen card of ' + card.citizen.fullName}
      >
        <p className="leader-role">{card.roleLabel}</p>
        <div className="leader-row">
          <CitizenAvatar
            avatarUrl={card.citizen.avatarUrl}
            username={card.citizen.username}
            className="leader-avatar"
            alt={'Avatar of ' + card.citizen.fullName}
          />
          <div style={{ minWidth: 0 }}>
            <p className="leader-name">{card.citizen.fullName}</p>
            <p className="leader-username">@{card.citizen.username}</p>
          </div>
        </div>
        {designation && <p className="leader-username" style={{ marginTop: 12 }}>{designation}</p>}
        <CitizenModal citizen={profileOpen ? card.citizen : null} designation={designation || card.roleLabel} onClose={closeProfile} />
      </div>
    );
  }

  return (
    <div className={'leader-card card' + (panelOpen ? ' is-nominating' : '')}>
      <p className="leader-role">{card.roleLabel}</p>
      <div className="leader-row">
        <div className="leader-avatar-empty" aria-hidden="true">
          {DashIcon}
        </div>
        <div style={{ minWidth: 0 }}>
          <p className="vacant-name">POSITION VACANT</p>
          <p className="vacant-sub">{panelOpen ? 'Choose a citizen below' : 'Awaiting appointment'}</p>
        </div>
      </div>

      {canAppoint && !panelOpen && (
        <button type="button" className="nominate-toggle" onClick={() => setPanelOpen(true)}>
          {UserPlusIcon}
          NOMINATE A CITIZEN
        </button>
      )}

      {canAppoint && panelOpen && (
        <div className="nominate-panel">
          <div className="search-box nominate-search">
            {SearchIcon}
            <input
              type="search"
              placeholder="Search by name or @username"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={'Search a citizen to appoint as ' + card.roleLabel}
            />
          </div>

          <div className="nominate-results">
            {query.trim() === '' ? (
              <p className="nominate-hint">Search the registry — tap a citizen to appoint them to this seat.</p>
            ) : searching ? (
              <p className="nominate-hint">Searching the registry…</p>
            ) : results && results.length > 0 ? (
              results.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className="nominate-row"
                  disabled={appointingId !== null}
                  onClick={() => appoint(c)}
                >
                  <CitizenAvatar avatarUrl={c.avatarUrl} username={c.username} className="nominate-avatar" alt={'Avatar of ' + c.fullName} />
                  <span className="nominate-who">
                    <span className="nominate-name">{c.fullName}</span>
                    <span className="nominate-username">@{c.username}</span>
                  </span>
                  <span className="nominate-cta">{appointingId === c.id ? '…' : 'APPOINT'}</span>
                </button>
              ))
            ) : (
              <p className="nominate-hint">No citizen found for “{query.trim()}”.</p>
            )}
          </div>

          <button type="button" className="nominate-cancel" onClick={closePanel}>
            CANCEL
          </button>
        </div>
      )}
    </div>
  );
}
