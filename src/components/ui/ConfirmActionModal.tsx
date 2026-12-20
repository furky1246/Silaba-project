import { AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: 'danger' | 'primary';
  isProcessing: boolean;
  errorMessage?: string | null;
  conflictActionLabel?: string;
  onConfirm: () => void;
  onConflictAction?: () => void;
}

export function ConfirmActionModal({
  isOpen,
  onClose,
  title,
  description,
  confirmLabel,
  confirmTone = 'danger',
  isProcessing,
  errorMessage,
  conflictActionLabel,
  onConfirm,
  onConflictAction,
}: ConfirmActionModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-[440px]"
      testId="confirm-action-modal"
    >
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-[20px] text-text-secondary">
          {description}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2.5 text-[13px] leading-[18px] text-warning"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-3.5 py-2 rounded-control border border-border bg-surface text-[13px] leading-[18px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary disabled:opacity-60 transition-colors"
          >
            Batal
          </button>

          {conflictActionLabel && onConflictAction ? (
            <button
              type="button"
              onClick={onConflictAction}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-primary hover:bg-primary-hover text-white text-[13px] leading-[18px] font-semibold shadow-card disabled:opacity-60 transition-colors"
            >
              {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{conflictActionLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConfirm}
              disabled={isProcessing}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control text-white text-[13px] leading-[18px] font-semibold shadow-card disabled:opacity-60 transition-colors ${
                confirmTone === 'danger'
                  ? 'bg-danger hover:bg-danger/90'
                  : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{confirmLabel}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
