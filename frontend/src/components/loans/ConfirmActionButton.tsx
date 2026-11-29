import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

type ConfirmTone = 'danger' | 'success' | 'primary' | 'dark';

interface ConfirmActionButtonProps {
  children: ReactNode;
  className: string;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: ConfirmTone;
  onConfirm: () => void;
}

const confirmToneClasses: Record<ConfirmTone, string> = {
  danger: 'bg-rose-700 text-white hover:bg-rose-800',
  success: 'bg-emerald-700 text-white hover:bg-emerald-800',
  primary: 'bg-[#1D4ED8] text-white hover:bg-blue-800',
  dark: 'bg-zinc-900 text-white hover:bg-zinc-800',
};

export function ConfirmActionButton({
  children,
  className,
  title,
  description,
  confirmLabel,
  confirmTone = 'primary',
  onConfirm,
}: ConfirmActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      cancelRef.current?.focus();
    } else if (wasOpen.current) {
      triggerRef.current?.focus();
      wasOpen.current = false;
    }
  }, [isOpen]);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;

    const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    const firstButton = buttons?.[0];
    const lastButton = buttons?.[buttons.length - 1];
    if (!firstButton || !lastButton) return;

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault();
      lastButton.focus();
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault();
      firstButton.focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className={className}
      >
        {children}
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            onKeyDown={handleDialogKeyDown}
            className="w-full max-w-md space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-xl"
          >
            <div className="space-y-2">
              <h2 id={titleId} className="font-display text-base font-bold text-zinc-900">
                {title}
              </h2>
              <p id={descriptionId} className="text-sm leading-relaxed text-zinc-600">
                {description}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onConfirm();
                }}
                className={`rounded-md px-4 py-2 text-xs font-semibold cursor-pointer ${confirmToneClasses[confirmTone]}`}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
