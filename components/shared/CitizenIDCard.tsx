/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/CitizenIDCard.tsx
   The digital citizen ID card, driven by real registry data (sequential
   citizen number instead of the demo hash). Ultra-premium official
   design: glass-over-charcoal surface, fine silver border, left-set
   national header, framed portrait, wrap-safe designation badge and a
   precise two-column registry block. Used on the profile page and as
   the live preview on the registration form. The ref-forwarding wrapper
   lets html-to-image export the exact card (decorations are real
   elements, not pseudo).
   ========================================================================== */

'use client';

import { forwardRef } from 'react';
import NationalCrest from './NationalCrest';
import CitizenAvatar from './CitizenAvatar';
import { fmtDate } from '@/lib/format';

export interface CitizenIDCardProps {
  fullName: string;
  username: string;
  citizenNumber: number | null;
  designation: string;
  joinedAt: string;
  avatarUrl: string | null;
  isPreview?: boolean;
}

function pad(n: number): string {
  return String(Math.max(1, n)).padStart(6, '0');
}

const CitizenIDCard = forwardRef<HTMLDivElement, CitizenIDCardProps>(
  function CitizenIDCard(
    { fullName, username, citizenNumber, designation, joinedAt, avatarUrl, isPreview = false },
    ref
  ) {
    const emptyName = !fullName;
    const emptyUsername = !username;
    return (
      <div
        ref={ref}
        className={'id-card' + (isPreview ? ' is-preview' : '')}
        id={isPreview ? undefined : 'id-card'}
      >
        {/* decorative layers — real elements so the PNG export keeps them */}
        <span className="id-sheen" aria-hidden="true" />
        <NationalCrest className="id-watermark" alt="" />

        {/* header — emblem left, republic name beside it */}
        <div className="id-top">
          <NationalCrest className="id-emblem" alt="" />
          <div className="id-top-text">
            <p className="id-nation">REPUBLIC OF XYQELTH</p>
            <p className="id-type">DIGITAL CITIZEN ID · OFFICIAL</p>
          </div>
        </div>

        <span className="id-rule" aria-hidden="true" />

        {/* citizen identity — portrait left, name first */}
        <div className="id-mid">
          {avatarUrl && username ? (
            <CitizenAvatar
              avatarUrl={avatarUrl}
              username={username}
              className="id-avatar"
              alt=""
            />
          ) : (
            <div className="id-avatar" aria-hidden="true" />
          )}
          <div className="id-idcol">
            <p className={'id-name' + (emptyName && isPreview ? ' is-empty' : '')}>
              {fullName || (isPreview ? 'YOUR FULL NAME' : '')}
            </p>
            <p className={'id-username' + (emptyUsername && isPreview ? ' is-empty' : '')}>
              @{username || (isPreview ? 'username' : '')}
            </p>
            <span className="id-designation">
              <span className="id-designation-gem" aria-hidden="true" />
              <span className="id-designation-text">{(designation || 'CITIZEN').toUpperCase()}</span>
            </span>
          </div>
        </div>

        {/* registry details — precise two-column block + the national motto */}
        <div className="id-bottom">
          <div className="id-fields">
            <div className="id-field">
              <span className="id-field-label">CITIZEN No.</span>
              <span className="id-field-value">
                {citizenNumber !== null ? 'XYQ-' + pad(citizenNumber) : (isPreview ? 'XYQ-······' : '')}
              </span>
            </div>
            <div className="id-field">
              <span className="id-field-label">ISSUED</span>
              <span className="id-field-value">
                {joinedAt ? fmtDate(joinedAt) : (isPreview ? fmtDate(new Date().toISOString()) : '')}
              </span>
            </div>
          </div>
          <p className="id-tagline">
            ONE REPUBLIC. ONE IDENTITY.
          </p>
        </div>

        <p className="id-micro">
          ISSUED UNDER THE NATIONAL REGISTRY ACT · NOT A TRAVEL DOCUMENT
        </p>
      </div>
    );
  }
);

export default CitizenIDCard;
