import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Shared accessible modal for the Admin Portal.
 * Renders via a React Portal on document.body with body scroll-lock,
 * pinned header, internally scrollable body, backdrop click, and Escape support
 * so tall modals never clip off-screen or collide with sticky navbars.
 */
export function AdminModal({
  isOpen,
  onClose,
  title,
  subtitle,
  eyebrow,
  maxWidthClass = 'max-w-lg',
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-deep/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`relative flex w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex-col overflow-hidden rounded-[4px] border border-parchment-line bg-parchment-light text-espresso shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-parchment-line bg-parchment-light px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {eyebrow && (
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gold-700">
                {eyebrow}
              </span>
            )}
            <h3 className="font-display text-lg sm:text-xl font-semibold text-espresso truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-[11px] text-clay truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-[3px] p-1.5 text-clay transition-colors hover:bg-parchment-deep hover:text-espresso"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
