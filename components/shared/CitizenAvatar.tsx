/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/CitizenAvatar.tsx
   Avatar with DiceBear fallback (per username) if the stored URL fails.
   The image source always follows the avatarUrl prop: when the parent
   hands us a new URL (the → button deals a fresh face, a save changes
   the stored avatar) the rendered image changes with it. The error
   fallback only overrides a BROKEN source, never a fresh prop.
   ========================================================================== */

'use client';

import { useState } from 'react';
import { diceBearAvatar } from '@/lib/format';

export default function CitizenAvatar({
  avatarUrl,
  username,
  className,
  alt,
}: {
  avatarUrl: string | null | undefined;
  username: string;
  className: string;
  alt?: string;
}) {
  const fallback = diceBearAvatar(username);
  /* Prop-sync reset (React's adjust-state-during-render pattern): the
     moment avatarUrl changes, drop any error override so the new source
     renders. useState alone keeps the FIRST url forever — that was the
     bug that froze the → button's fresh avatar. */
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [seenProp, setSeenProp] = useState<string | null>(avatarUrl ?? null);
  const propSrc = avatarUrl ?? null;
  if (propSrc !== seenProp) {
    setSeenProp(propSrc);
    setErrorSrc(null);
  }
  const src = errorSrc ?? propSrc ?? fallback;
  return (
    <img
      className={className}
      src={src}
      alt={alt ?? 'Avatar of ' + username}
      onError={() => {
        if (src !== fallback) setErrorSrc(fallback);
      }}
      loading="lazy"
    />
  );
}
