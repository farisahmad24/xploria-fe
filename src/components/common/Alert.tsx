import type { ReactNode } from 'react';
import { toneStyle, type Tone } from '@/components/common/feedback';

type AlertProps = {
  tone: Tone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

/** Kotak peringatan di dalam halaman. */
export default function Alert({ tone, title, children, action, className = '' }: AlertProps) {
  const { icon: Icon, iconColor, box } = toneStyle[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-col gap-3 rounded-2xl border p-4 text-left text-sm sm:flex-row sm:items-center sm:justify-between ${box} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
        <div className="leading-relaxed">
          {title && <p className="font-bold">{title}</p>}
          <div>{children}</div>
        </div>
      </div>
      {action}
    </div>
  );
}
