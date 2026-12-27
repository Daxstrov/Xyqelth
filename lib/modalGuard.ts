/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/modalGuard.ts
   Touch-ghost guard for modals rendered inside clickable hosts.

   On phones, tapping a modal's close button can leave a synthesized
   "ghost" click that lands on the clickable card underneath AFTER the
   modal has unmounted — instantly re-opening the modal, so the card
   looks like it bounces back open. The ghost is worse than it sounds:
   some devices delay the synthesized click by 300ms+, and a history
   restore (hardware BACK closing the modal) can rebuild the cards, so
   any per-instance timestamp dies with the remount. That is why this
   guard lives at MODULE level (it survives remounts) and the window is
   a full 1.2s — longer than click synthesis AND the restore cycle.

   MOUSE GETS A SHORT WINDOW, not a full exemption: a ghost tap only
   exists after a TOUCH, but a desktop double-click has its own stray —
   the second click of a BACK-button double-click lands on the card
   underneath after the modal unmounted and would bounce the card right
   back open ("bounce back karke wapas aa raha"). That stray always
   arrives within the system double-click interval, so mouse uses a
   450ms window: shorter than any deliberate re-aim (moving the cursor
   to another card and clicking takes longer), long enough to cover the
   stray. Touch keeps the full 1.2s. The tracker below records the
   pointer kind of every REAL pointerdown; a touch ghost has no
   pointerdown of its own (its gesture started on the modal's button),
   so it inherits the touch kind and stays suppressed.
   ========================================================================== */

const SUPPRESS_MS = 1200; /* touch: click synthesis + restore cycle */
const SUPPRESS_MOUSE_MS = 450; /* mouse: the double-click stray window */
let lastClosedAt = 0;
let lastPointerKind = 'mouse';
let trackerInstalled = false;

/* WHERE the last close gesture physically happened. In real browsers a
   fast double-click's second click gets retargeted by the browser to
   whatever sits under the cursor once the modal unmounts — usually the
   card behind it — and arrives as a perfectly ordinary click. Timing
   windows and e.detail alone missed it; the position does not. */
let closeX = -99999;
let closeY = -99999;
let closePosT = 0;

function installPointerTracker(): void {
  if (trackerInstalled || typeof window === 'undefined') return;
  trackerInstalled = true;
  /* Capture phase, so React's stopPropagation anywhere in the tree
     cannot hide a pointerdown from us; passive, it never blocks. */
  window.addEventListener(
    'pointerdown',
    (e) => {
      lastPointerKind = e.pointerType === 'mouse' || e.pointerType === 'pen' ? e.pointerType : 'touch';
    },
    { capture: true, passive: true },
  );
}

/** Called by the Modal shell the moment it closes, by any route
    (button, backdrop, ESC, unmount) and on hardware-BACK closes.
    Pass the pointer position when the close came from an actual
    pointer gesture on the button or backdrop. */
export function noteModalClosed(x?: number, y?: number): void {
  const now = Date.now();
  lastClosedAt = now;
  if (typeof x === 'number' && typeof y === 'number') {
    closeX = x;
    closeY = y;
    closePosT = now;
  }
}

/** True when a click at (x, y) lands where a modal was closed less
    than 800ms ago (within 80px). Such a click is the retargeted stray
    of a fast double-click — or a replayed ghost — never a deliberate
    card open. Deliberate browsing aims at a DIFFERENT card, far from
    this spot, and is never blocked. */
export function isNearRecentClose(x: number, y: number): boolean {
  const now = Date.now();
  if (now - closePosT > 800 || now - lastClosedAt > 800) return false;
  const dx = x - closeX;
  const dy = y - closeY;
  return dx * dx + dy * dy <= 80 * 80;
}

/** True while a just-closed modal's ghost tap could still land.
    Touch gets the long window; mouse only the double-click stray
    window — deliberate re-aiming takes longer than 450ms anyway. */
export function isModalCloseSuppressed(): boolean {
  installPointerTracker();
  const windowMs = lastPointerKind === 'mouse' ? SUPPRESS_MOUSE_MS : SUPPRESS_MS;
  return Date.now() - lastClosedAt < windowMs;
}
