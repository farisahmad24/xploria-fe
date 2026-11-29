import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from 'lucide-react';

/** Empat jenis pesan yang dipakai bersama oleh Toast, Alert, dan ConfirmDialog. */
export type Tone = 'success' | 'error' | 'warning' | 'info';

export type ToastFn = (message: string, tone?: Tone) => void;

export const toneStyle: Record<Tone, { icon: LucideIcon; iconColor: string; soft: string; box: string }> = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
    soft: 'bg-emerald-50',
    box: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  error: {
    icon: XCircle,
    iconColor: 'text-rose-600',
    soft: 'bg-rose-50',
    box: 'border-rose-200 bg-rose-50 text-rose-900',
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
    soft: 'bg-amber-50',
    box: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  info: {
    icon: Info,
    iconColor: 'text-[#286EF2]',
    soft: 'bg-blue-50',
    box: 'border-blue-200 bg-blue-50 text-slate-800',
  },
};
