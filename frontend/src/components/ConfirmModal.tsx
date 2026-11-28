import { useEffect } from 'react';
import { CloseIcon } from './Icons';

type ConfirmModalProps = {
  open: boolean;
  eyebrow?: string;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  open,
  eyebrow = 'Konfirmasi',
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
  busy = false,
  onConfirm,
  onCancel
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open || busy) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div className="cin-modal-backdrop" onClick={() => !busy && onCancel()} role="presentation">
      <div
        className="cin-modal cin-modal--confirm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="cin-modal-head">
          <div>
            <span className="cin-modal-eyebrow">{eyebrow}</span>
            <h2 id="confirm-modal-title" className="cin-modal-title">
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="cin-modal-close"
            onClick={onCancel}
            disabled={busy}
            aria-label="Tutup"
          >
            <CloseIcon />
          </button>
        </div>

        <p className="cin-confirm-desc">{description}</p>

        <div className="cin-modal-actions">
          <button
            type="button"
            className="cin-btn cin-btn--ghost"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={
              variant === 'danger'
                ? 'cin-btn cin-btn--danger-solid'
                : 'cin-btn cin-btn--primary'
            }
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
