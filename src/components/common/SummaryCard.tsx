import type { ComponentType, CSSProperties, ReactNode } from 'react';
import { cardTheme } from '@/lib/cardTheme';

type Props = {
  index: number;
  Icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
};

export default function SummaryCard({ index, Icon, label, value, note, active = false, onClick, className = '' }: Props) {
  const theme = cardTheme(index);
  const ring = active ? 'ring-2 ring-offset-2 ring-offset-[#E6F2FD]' : '';
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick, 'aria-pressed': active } : {})}
      className={`group w-full rounded-2xl p-4 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5 ${theme.gradient} ${ring} ${className}`}
      style={{ '--tw-ring-color': theme.iconBg } as CSSProperties}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm sm:h-12 sm:w-12"
          style={{ backgroundColor: theme.iconBg }}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium leading-snug text-slate-700">{label}</p>
          <div className="mt-1 truncate text-xl font-bold text-slate-900 sm:text-2xl">{value}</div>
        </div>
      </div>
      {note && (
        <div className="mt-4">
          <span
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold"
            style={{ color: theme.accent }}
          >
            {note}
          </span>
        </div>
      )}
    </Tag>
  );
}
