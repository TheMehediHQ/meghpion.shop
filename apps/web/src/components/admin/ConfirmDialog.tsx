import React from 'react';
import { AdminModal } from './AdminModal';
import { AlertCircleIcon } from './icons';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  busy?: boolean;
}

/**
 * Branded confirmation modal replacing native browser confirm() dialogs
 * across the Admin Panel for delete and destructive actions.
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
}: ConfirmDialogProps) {
  return (
    <AdminModal
      isOpen={isOpen}
      onClose={busy ? () => {} : onClose}
      title={title}
      maxWidthClass="max-w-sm"
    >
      <div className="space-y-4 text-xs">
        <div
          className={`flex items-start gap-3 rounded-[4px] border p-3.5 ${
            tone === 'danger'
              ? 'border-crimson-200 bg-crimson-50 text-crimson-800'
              : 'border-gold-400/50 bg-gold-50 text-espresso'
          }`}
        >
          <span className="mt-0.5 shrink-0">
            <AlertCircleIcon />
          </span>
          <p className="leading-relaxed">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-parchment-line pt-3">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-[3px] px-4 py-2 font-medium text-clay transition-colors hover:bg-parchment-deep hover:text-espresso disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-[3px] px-4 py-2 font-semibold text-parchment shadow-sm transition-colors disabled:opacity-60 ${
              tone === 'danger'
                ? 'bg-crimson-700 hover:bg-crimson-800'
                : 'bg-ink border border-gold-500/40 hover:bg-burgundy-dark'
            }`}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </AdminModal>
  );
}
