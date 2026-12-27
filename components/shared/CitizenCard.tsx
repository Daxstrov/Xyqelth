/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/CitizenCard.tsx
   The preserved citizen card (avatar, name, @username, role tag, socials).
   Tapping anywhere on the card opens the citizen identity card (modal)
   with the full public record — the X and Instagram buttons stay direct
   links and do not trigger the modal.
   ========================================================================== */

'use client';

import { useState } from 'react';
import CitizenAvatar from './CitizenAvatar';
import CitizenModal from './CitizenModal';
import { isModalCloseSuppressed, isNearRecentClose } from '@/lib/modalGuard';
import type { PublicCitizen } from '@/types/citizen';

const XIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15" aria-hidden="true">
    <path d="M17.9 3H20.6l-6.1 7 7.2 9.5h-5.7l-4.4-5.8-5 5.8H3.9l6.5-7.5L3.5 3h5.8l4 5.3L17.9 3Zm-1 14.7h1.5L7.7 4.7H6.1l10.8 13Z" />
  </svg>
);

const GlobeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" width="15" height="15" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9s1.3-6.4 3.9-9Z" />
  </svg>
);

export default function CitizenCard({
  citizen,
  designation,
}: {
  citizen: PublicCitizen;
  designation: string;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const xHandle = citizen.xUsername?.replace(/^@/, '');
  /* Swallow the touch ghost-click: right after a modal closes, a
     synthesized tap can land on a card and bounce it straight back open
     — sometimes 300ms+ later, sometimes after a history restore rebuilt
     these very cards. The old per-instance timestamp reset on every
     remount, which is exactly when the ghost lands, so the ONE source
     of truth is now the module-level guard in modalGuard.ts — it
     survives remounts and covers every card, this one included. */
  /* e.detail > 1 kills the second click of a double-click, and
     isNearRecentClose kills ANY click that lands where the modal was
     just closed (within 80px / 800ms): in real browsers a fast
     double-click's clicks get retargeted to whatever now sits under
     the cursor — often THIS very card — so the close button never even
     sees them and the card bounces back open. Keyboard events carry no
     position, so Enter/Space still work. */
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
    <article
      className="card citizen-card is-tappable"
      onClick={openProfile}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProfile();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={'Open the citizen card of ' + citizen.fullName}
    >
      <div className="citizen-top">
        <CitizenAvatar avatarUrl={citizen.avatarUrl} username={citizen.username} className="citizen-avatar" />
        <div className="citizen-id">
          <p className="citizen-name">{citizen.fullName}</p>
          <p className="citizen-username">@{citizen.username}</p>
        </div>
      </div>
      <div className="citizen-foot">
        <span className="role-tag">{designation}</span>
        {(xHandle || citizen.instaUsername) && (
          <div className="socials">
            {xHandle && (
              <a
                className="social-btn"
                href={'https://x.com/' + xHandle}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X profile"
                title="X"
                onClick={(e) => e.stopPropagation()}
              >
                {XIcon}
              </a>
            )}
            {citizen.instaUsername && (
              <a
                className="social-btn"
                href={'https://instagram.com/' + citizen.instaUsername.replace(/^@/, '')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram profile"
                title="Instagram"
                onClick={(e) => e.stopPropagation()}
              >
                {GlobeIcon}
              </a>
            )}
          </div>
        )}
      </div>
      <CitizenModal citizen={profileOpen ? citizen : null} designation={designation} onClose={closeProfile} />
    </article>
  );
}
