import { DAY_NAMES } from '@/lib/places';
import type { DayHours } from '@/types/place';

const timeClass =
  'rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#286EF2] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400';

export default function HoursEditor({ value, onChange }: { value: DayHours[]; onChange: (hours: DayHours[]) => void }) {
  const update = (index: number, patch: Partial<DayHours>) =>
    onChange(value.map((day, i) => (i === index ? { ...day, ...patch } : day)));

  return (
    <div>
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {value.map((day, index) => (
          <li key={DAY_NAMES[index]} className="flex flex-wrap items-center gap-2 px-3 py-2">
            <span className="w-16 text-xs font-bold text-slate-700">{DAY_NAMES[index]}</span>
            <input
              type="time"
              aria-label={`Jam buka ${DAY_NAMES[index]}`}
              value={day.open}
              disabled={day.closed}
              onChange={(e) => update(index, { open: e.target.value })}
              className={timeClass}
            />
            <span className="text-xs text-slate-400">s.d.</span>
            <input
              type="time"
              aria-label={`Jam tutup ${DAY_NAMES[index]}`}
              value={day.close}
              disabled={day.closed}
              onChange={(e) => update(index, { close: e.target.value })}
              className={timeClass}
            />
            <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500">
              <input
                type="checkbox"
                checked={day.closed}
                onChange={(e) => update(index, { closed: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#286EF2]"
              />
              Libur
            </label>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange(value.map(() => ({ ...value[0] })))}
        className="mt-2 text-xs font-bold text-[#286EF2] hover:underline"
      >
        Samakan semua hari dengan Senin
      </button>
    </div>
  );
}
