/* ==========================================================================
   REPUBLIC OF XYQELTH — components/layout/WelcomeGate.tsx
   The preserved welcome screen. Shown once per device: an inline script in
   the root layout adds .pre-gate to <html> for first-time visitors before
   first paint, so the app never flashes behind the gate.
   ========================================================================== */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import NationalCrest from '@/components/shared/NationalCrest';

const STORAGE_KEY = 'xyq.welcomed';

/* localStorage throws in some browsers (private mode, hardened settings) —
   a crash here would leave the gate and .pre-gate stuck forever. */
function readWelcomed(): boolean {
  try {
    return !!window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return true; // treat as a returning visitor — never trap the app behind the gate
  }
}

function markWelcomed(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // storage unavailable — the gate simply shows again next visit
  }
}

export default function WelcomeGate() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  /* One entrance only — the auto-dismiss timer and the ENTER button both
     go through this, so the gate can never double-fire. */
  const enteredRef = useRef(false);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    markWelcomed();
    setLeaving(true);
    setTimeout(() => setVisible(false), 500);
  }, []);

  useEffect(() => {
    if (!readWelcomed()) {
      setVisible(true);
      /* Auto-let-in after a few seconds: a first-time visitor (or a device
         that lost its storage) is never trapped behind the gate — and if
         the tab is throttled mid-fade, the CSS pointer-events fix keeps
         every tap passing through to the app. */
      const auto = setTimeout(() => enter(), 3500);
      return () => clearTimeout(auto);
    }
  }, [enter]);

  if (!visible) return null;

  return (
    <div
      className={'welcome' + (leaving ? ' leaving' : '')}
      role="dialog"
      aria-label="Welcome to the Republic of Xyqelth"
    >
      <div className="welcome-inner">
        <NationalCrest className="welcome-emblem wa-1" alt="National emblem" />
        <p className="welcome-label wa-2">WELCOME TO</p>
        <h1 className="welcome-title wa-2">REPUBLIC OF XYQELTH</h1>
        <p className="welcome-tagline wa-3">ONE REPUBLIC. ONE IDENTITY.</p>
        <p className="welcome-sub wa-4">A new digital nation begins.</p>
        <button type="button" onClick={enter} className="btn btn-primary btn-lg wa-5">
          ENTER THE REPUBLIC <span className="arrow">→</span>
        </button>
      </div>
    </div>
  );
}
