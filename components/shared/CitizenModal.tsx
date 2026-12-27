/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/CitizenModal.tsx
   The citizen identity card: opened wherever a citizen's name, avatar or
   username is tapped — leader cards, registry search results, directory
   cards and election candidates. Shows the public record only: name,
   username, constitutional seat, X and Instagram handles and bio.
   ========================================================================== */

'use client';

import Modal from './Modal';
import CitizenAvatar from './CitizenAvatar';
import type { PublicCitizen } from '@/types/citizen';

const XIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
    <path d="M17.9 3H20.6l-6.1 7 7.2 9.5h-5.7l-4.4-5.8-5 5.8H3.9l6.5-7.5L3.5 3h5.8l4 5.3L17.9 3Zm-1 14.7h1.5L7.7 4.7H6.1l10.8 13Z" />
  </svg>
);

const InstaIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" width="16" height="16" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export default function CitizenModal({
  citizen,
  designation,
  onClose,
}: {
  citizen: PublicCitizen | null;
  designation?: string;
  onClose: () => void;
}) {
  if (!citizen) return null;
  const xHandle = citizen.xUsername?.replace(/^@/, '');
  const instaHandle = citizen.instaUsername?.replace(/^@/, '');
  /* The constitutional rank never shows its internal name — the seat
     always reads in the Republic's public language. */
  const seat =
    designation ||
    (citizen.role === 'Founder'
      ? 'National Convener of the Republic'
      : citizen.role === 'Administrator'
        ? 'Administrator of the Republic'
        : 'Citizen of the Republic');

  return (
    <Modal open={true} onClose={onClose} title="CITIZEN OF THE REPUBLIC" small closeLabel="BACK">
      <div className="idcard">
        <div className="idcard-top">
          <CitizenAvatar
            avatarUrl={citizen.avatarUrl}
            username={citizen.username}
            className="idcard-avatar"
            alt={'Avatar of ' + citizen.fullName}
          />
          <div className="idcard-id">
            <p className="idcard-name">{citizen.fullName}</p>
            <p className="idcard-username">@{citizen.username}</p>
          </div>
        </div>

        <div className="idcard-rows">
          <div className="idcard-row">
            <span className="idcard-label">SEAT</span>
            <span className="idcard-value">{seat}</span>
          </div>
          <div className="idcard-row">
            <span className="idcard-label">CITIZEN Nº</span>
            <span className="idcard-value">XYQ-{String(citizen.citizenNumber).padStart(6, '0')}</span>
          </div>
          <div className="idcard-row">
            <span className="idcard-label">X (TWITTER)</span>
            <span className="idcard-value">
              {xHandle ? (
                <a className="idcard-link" href={'https://x.com/' + xHandle} target="_blank" rel="noopener noreferrer">
                  {XIcon} @{xHandle}
                </a>
              ) : (
                <span className="idcard-empty">Not linked</span>
              )}
            </span>
          </div>
          <div className="idcard-row">
            <span className="idcard-label">INSTAGRAM</span>
            <span className="idcard-value">
              {instaHandle ? (
                <a className="idcard-link" href={'https://instagram.com/' + instaHandle} target="_blank" rel="noopener noreferrer">
                  {InstaIcon} @{instaHandle}
                </a>
              ) : (
                <span className="idcard-empty">Not linked</span>
              )}
            </span>
          </div>
        </div>

        {/* BIO is always visible — an empty bio reads as "Not added yet"
            so the section never disappears. Bios are set in EDIT PROFILE
            (SAVE CHANGES stores them in citizens.bio). */}
        <p className="idcard-bio">{citizen.bio || 'Not added yet — set your bio in EDIT PROFILE.'}</p>
      </div>
    </Modal>
  );
}
