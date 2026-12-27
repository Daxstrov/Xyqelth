/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/modalHistory.ts
   ONE module-level owner of the modal/history contract.

   Every open modal pushes ONE history entry (so the phone's hardware
   BACK closes the modal instead of leaving the page) and every close
   pops it again. Per-component effects could not be trusted with this:
   a component that remounts (search re-render, restore) or unmounts
   through a Next navigation leaves its entry behind, and the stack
   slowly fills with stale "ghost" entries — the next hardware BACK
   then eats one press doing nothing, which reads as "back is broken".

   This manager keeps a module-level depth (it survives remounts),
   drives every pop through ONE popstate handler, and heals ghosts:

   1. Hardware BACK with modals open  → close every open modal, then
      pop whatever entries are now stranded above the page.
   2. Programmatic close (BACK / X / backdrop / ESC) → pop our entry
      only if it is still the top one; a Next navigation may have
      already buried it, in which case it becomes a ghost.
   3. A popstate that lands on a ghost entry with no modal open →
      skip it silently (same URL, invisible) and keep going.

   The state marker never clobbers the Next router's own state — it is
   always spread on top of what is already there.
   ========================================================================== */

import { noteModalClosed } from './modalGuard';

type Listener = () => void;

let depth = 0; // modal entries currently pushed onto the history stack
let expectingPop = 0; // programmatic pops in flight (history.back is async)
let installed = false;
const listeners = new Set<Listener>();

function markerNow(): number {
  if (typeof history === 'undefined') return 0;
  const marker = (history.state || {}).__xyqModal;
  return typeof marker === 'number' ? marker : 0;
}

function pop(): void {
  expectingPop += 1;
  try {
    history.back();
  } catch {
    expectingPop -= 1;
    depth = 0;
  }
}

function install(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('popstate', () => {
    const marker = markerNow();

    // Our own programmatic pop landed — just resync from the stack.
    if (expectingPop > 0) {
      expectingPop -= 1;
      depth = marker;
      if (listeners.size === 0 && marker > 0) pop(); // heal ghosts below
      return;
    }

    // Hardware BACK with modals open: the entries are already consumed —
    // close every open modal, then clean any stranded entries.
    if (listeners.size > 0) {
      depth = marker;
      noteModalClosed();
      Array.from(listeners).forEach((fn) => fn());
      while (depth > 0 && listeners.size === 0) pop();
      return;
    }

    // No modals open and we landed on a ghost entry (left behind by a
    // navigation-unmount) — skip it silently; the URL never changes.
    if (marker > 0) {
      depth = marker;
      pop();
    } else {
      depth = 0;
    }
  });
}

/** Called by the Modal shell when a modal opens. Pushes one entry. */
export function modalOpened(): void {
  install();
  depth += 1;
  try {
    const prev = history.state || {};
    history.pushState({ ...prev, __xyqModal: depth }, '');
  } catch {
    depth -= 1;
  }
}

/** Called when a modal closes itself (button / backdrop / ESC / unmount).
    Pops our entry only while it is still the top one — after a real Next
    navigation the marker is buried and the ghost heals on the next pop. */
export function modalClosed(): void {
  if (depth > 0 && markerNow() === depth) {
    depth -= 1;
    pop();
  }
}

/** Hardware BACK / restore closes the modal through this listener. The
    returned untrack function must run when the modal unmounts. */
export function track(listener: Listener): () => void {
  install();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
