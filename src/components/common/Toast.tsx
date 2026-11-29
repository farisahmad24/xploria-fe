import { useCallback, useEffect, useState } from 'react';
import { toneStyle, type Tone, type ToastFn } from '@/components/common/feedback';

const DURATION_MS = 2800;

export type ToastState = { id: number; message: string; tone: Tone };

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback<ToastFn>((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return { toast, showToast };
}

/** Notifikasi singkat di tengah layar. Tidak menghalangi klik di belakangnya. */
export default function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  const { icon: Icon, iconColor, soft } = toneStyle[toast.tone];

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center p-4 print:hidden">
      <div
        key={toast.id}
        role={toast.tone === 'error' ? 'alert' : 'status'}
        className="animate-fade-in-up flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl border border-slate-100 bg-white px-6 py-5 text-center shadow-2xl"
      >
        <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${soft}`}>
          <Icon className={`h-6 w-6 ${iconColor}`} />
        </span>
        <p className="text-sm font-semibold text-slate-800">{toast.message}</p>
      </div>
    </div>
  );
}
