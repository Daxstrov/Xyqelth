/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/Modal.tsx
   The original modal shell (backdrop blur, entrance animation, ESC to
   close, body scroll lock) rebuilt around React state.
   ========================================================================== */

'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { noteModalClosed } from '@/lib/modalGuard';
import { modalClosed, modalOpened, track } from '@/lib/modalHistory';

export default function Modal({
  open,
  onClose,
  title,
  children,
  small = false,
  closeLabel = '',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  small?: boolean;
  /** When set (e.g. "BACK"), the close button renders this text instead
      of the cross icon — same close behavior, clearer affordance. */
  closeLabel?: string;
}) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  /* Announce every close (X, backdrop, ESC, BACK, UNMOUNT) so clickable
     hosts can swallow the touch ghost-click that would otherwise re-open
     them. The unmount path matters: host-rendered modals (citizen cards,
     leader cards) unmount the whole shell on close instead of flipping
     open to false — without this the guard never arms. */
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return () => {
        if (wasOpenRef.current) {
          wasOpenRef.current = false;
          noteModalClosed();
        }
      };
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      noteModalClosed();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      if (!document.querySelector('.modal-root:not([hidden])')) {
        document.body.classList.remove('modal-open');
      }
    };
  }, [open]);

  /* HISTORY-INTEGRATED CLOSE — the phone's hardware BACK closes the open
     modal instead of leaving the page. The push/pop bookkeeping lives in
     ONE module-level owner (lib/modalHistory.ts): per-component effects
     could not survive remounts and Next navigations, and their leftover
     entries made hardware BACK eat presses ("back is broken"). Here the
     shell only registers a close listener and asks the owner to open and
     close — depth, ghost-healing and router-state preservation are all
     handled there. */
  useEffect(() => {
    if (!open) return;
    let closedBySystem = false;
    const untrack = track(() => {
      closedBySystem = true; // hardware BACK / restore already consumed the entry
      noteModalClosed(); // arm the ghost guard — a delayed synthesized tap must not bounce the card back open
      onCloseRef.current();
    });
    modalOpened();
    return () => {
      untrack();
      if (!closedBySystem) modalClosed();
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const focusable = document.getElementById('modal-first-field');
      if (focusable) setTimeout(() => focusable.focus(), 60);
    }
  }, [open]);

  if (!open) return null;

  return (
    /* stopPropagation: some hosts (citizen cards, leader cards) render this
       modal INSIDE their clickable wrapper — without it the close tap
       bubbles up and instantly re-opens the modal. */
    <div
      className="modal modal-root"
      role="presentation"
      onClick={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div
        className="modal-backdrop"
        onPointerDown={(e) => {
          /* Record WHERE the close gesture started (every pointer
             type) — the host cards consult this via isNearRecentClose
             to kill the retargeted stray clicks that land at this spot
             right after the modal unmounts. */
          noteModalClosed(e.clientX, e.clientY);
        }}
        onClick={(e) => {
          noteModalClosed(e.clientX, e.clientY);
          onClose();
        }}
        onPointerUp={(e) => {
          /* Touch browsers mis-target the synthesized click on fixed
             overlays when the page behind is scrolled — the pointer
             events still land correctly, so close on pointer too. */
          if (e.pointerType !== 'mouse') {
            e.stopPropagation();
            onClose();
          }
        }}
        onTouchEnd={(e) => {
          /* Third belt for phones without reliable pointer events:
             touchend is universal and fires before any click. */
          e.stopPropagation();
          onClose();
        }}
      />
      <div className={'modal-card' + (small ? ' modal-card-sm' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="modal-close"
            /* pointerdown is the FIRST belt: it fires the instant the
               finger lands, BEFORE the browser can hijack a slightly-
               moving tap as a scroll gesture (touchcancel). On phones
               inside a scrollable modal card the later touchend and the
               synthesized click sometimes never arrive at all — and then
               BACK reads as dead ("kuch nahi hota"). Closing here makes
               that impossible. */
            onPointerDown={(e) => {
              /* THE primary close, for EVERY pointer type. pointerdown
                 is the first event of the gesture and cannot be
                 retargeted: in real browsers a fast double-click's
                 pointerup and click get redirected to whatever now
                 sits under the cursor (the card behind the modal), so
                 the click NEVER reaches this button and the modal
                 never closes. Closing here makes that impossible, and
                 it records WHERE the close happened so the host cards
                 can kill any stray click landing at this exact spot
                 (isNearRecentClose in modalGuard.ts). */
              noteModalClosed(e.clientX, e.clientY);
              e.stopPropagation();
              onClose();
            }}
            onClick={(e) => {
              /* Belt for environments without pointer events; also
                 re-records the close position. */
              noteModalClosed(e.clientX, e.clientY);
              e.stopPropagation();
              onClose();
            }}
            onPointerUp={(e) => {
              /* Same synthesized-click mis-target: on touch, close on
                 pointerup — it fires on the right element, instantly,
                 before the browser even synthesizes the click. Mouse
                 users keep the normal click path. */
              if (e.pointerType !== 'mouse') {
                e.stopPropagation();
                onClose();
              }
            }}
            onTouchEnd={(e) => {
              /* Third belt: touchend is universal on touch devices and
                 always fires on the element the finger actually left —
                 no click synthesis involved. */
              e.stopPropagation();
              onClose();
            }}
            aria-label={closeLabel ? 'Back' : 'Close'}
          >
            {closeLabel ? <span className="modal-close-text">{closeLabel}</span> : <X size={16} strokeWidth={1.8} />}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
