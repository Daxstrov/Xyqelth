/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/ConfirmationModal.tsx
   The PLEASE CONFIRM dialog, used for every destructive or final action.
   ========================================================================== */

'use client';

import Modal from './Modal';

export default function ConfirmationModal({
  open,
  title = 'PLEASE CONFIRM',
  text,
  confirmLabel = 'CONFIRM',
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title?: string;
  text: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} small>
      <p className="modal-text">{text}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
          CANCEL
        </button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
          {busy ? 'WORKING…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
