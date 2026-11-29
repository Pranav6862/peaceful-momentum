import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  darkMode: boolean;
  /** Styles the confirm button as destructive. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * An in-app confirmation. Deliberately not window.confirm: the native dialog
 * looks like a browser warning, cannot be styled, and blocks the whole tab.
 *
 * Accessibility: focus moves to Cancel on open (the safe choice), Escape
 * cancels, and Tab stays inside the dialog while it is open.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  darkMode,
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== 'Tab') return;
      // Keep focus inside the dialog.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>('button');
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen, onCancel]);

  const panelBg = darkMode
    ? 'bg-[#1c1c28] border-[#3a3a4e]'
    : 'bg-white border-rose-100';
  const titleInk = darkMode ? 'text-rose-50' : 'text-slate-700';
  const bodyInk = darkMode ? 'text-slate-400' : 'text-slate-500';

  const quietButton = darkMode
    ? 'border-[#3a3a4e] text-slate-300 hover:bg-[#262636]'
    : 'border-rose-100 text-slate-600 hover:bg-rose-50';
  const dangerButton = darkMode
    ? 'bg-[#43222c] border-[#6d3242] text-rose-100 hover:bg-[#52273366]'
    : 'bg-[#fbe9ec] border-[#e7bfc7] text-[#8a4655] hover:bg-[#f7dde2]';

  return (
    <AnimatePresence>
      {isOpen && (
      <motion.div
        className="fixed inset-0 z-[60] flex items-center justify-center px-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      >
        {/* Backdrop. Clicking outside cancels, never confirms. */}
        <div
          className="absolute inset-0"
          style={{ background: 'rgba(0,0,0,0.32)', backdropFilter: 'blur(3px)' }}
          onClick={onCancel}
        />

        <motion.div
          ref={panelRef}
          className={`relative w-full max-w-[22rem] rounded-2xl border p-5 shadow-2xl ${panelBg}`}
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        >
          <h2
            id="confirm-title"
            className={`text-[19px] font-normal leading-snug ${titleInk}`}
            style={{ fontFamily: 'Crimson Pro, serif' }}
          >
            {title}
          </h2>
          <p id="confirm-description" className={`text-[14px] leading-relaxed mt-2 ${bodyInk}`}>
            {description}
          </p>

          <div className="flex gap-2 mt-5">
            <button
              ref={cancelRef}
              type="button"
              onClick={onCancel}
              className={`flex-1 min-h-11 rounded-xl border text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${quietButton}`}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 min-h-11 rounded-xl border text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${destructive ? dangerButton : quietButton}`}
            >
              {confirmLabel}
            </button>
          </div>
        </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
