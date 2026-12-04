import { CheckCircle2, Users, Wallet, TrendingUp, type LucideIcon } from 'lucide-react';
import SlantedTicket from '@/components/common/SlantedTicket';
import type { StatItem } from '@/data/dashboardData';
import { buildSmoothPath } from '@/lib/chartPath';
import { cardTheme } from '@/lib/cardTheme';

const iconById: Record<StatItem['id'], LucideIcon | typeof SlantedTicket> = {
  tickets: SlantedTicket,
  validated: CheckCircle2,
  visitors: Users,
  revenue: Wallet,
};

const themeIndex: Record<StatItem['id'], number> = { tickets: 0, validated: 1, visitors: 2, revenue: 3 };

function buildSparkPath(points: number[], width: number, height: number) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const step = width / (points.length - 1);
  return buildSmoothPath(
    points.map((value, i) => ({
      x: i * step,
      y: height - ((value - min) / range) * height,
    }))
  );
}

function Sparkline({ points, color }: { points: number[]; color: string }) {
  const width = 80;
  const height = 28;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-7 w-20 overflow-visible" aria-hidden="true">
      <path
        d={buildSparkPath(points, width, height)}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function StatCard({ item, delay }: { item: StatItem; delay: number }) {
  const Icon = iconById[item.id];
  const theme = cardTheme(themeIndex[item.id]);

  return (
    <article
      className={`animate-fade-in-up group rounded-2xl p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${theme.gradient}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
          style={{ backgroundColor: theme.iconBg }}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-700">{item.label}</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-900 sm:text-2xl">{item.value}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold"
          style={{ color: theme.accent }}
        >
          <TrendingUp className="h-3 w-3" />
          {item.change}
        </span>
        <span className="opacity-90 transition-opacity group-hover:opacity-100">
          <Sparkline points={item.spark} color="#FFFFFF" />
        </span>
      </div>
    </article>
  );
}
