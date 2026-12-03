import { useEffect, type ReactNode } from 'react';
import { toneStyle, type Tone } from '@/components/common/feedback';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  tone?: Tone;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
};

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  tone = 'error',
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const { icon: Icon, iconColor, soft } = toneStyle[tone];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="animate-fadeIn fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="animate-scaleUp relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-7"
      >
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${soft}`}>
          <Icon className={`h-7 w-7 ${iconColor}`} />
        </span>
        <h3 className="mt-4 text-lg font-black text-slate-900">{title}</h3>
        <div className="mt-2 text-sm leading-relaxed text-slate-500">{message}</div>
        {children && <div className="mt-4 text-left">{children}</div>}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 rounded-xl py-2.5 text-sm font-bold text-white ${
              tone === 'error' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#286EF2] hover:bg-blue-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
