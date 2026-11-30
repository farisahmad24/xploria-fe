import { toIsoDate } from '@/lib/bookings';
import { PERIOD_LABEL, describeRange, periodRange, savePeriodChoice, type PeriodChoice, type PeriodPreset } from '@/lib/reportPeriod';

const dateClass =
  'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#286EF2] focus:outline-none';

export default function PeriodFilter({ choice }: { choice: PeriodChoice }) {
  const today = toIsoDate(new Date());

  const pick = (preset: PeriodPreset) => {
    // Rentang sendiri dimulai dari periode yang sedang dilihat.
    const current = periodRange(choice);
    savePeriodChoice(
      preset === 'custom'
        ? { preset, from: current.from || `${today.slice(0, 7)}-01`, to: current.to || today }
        : { preset, from: '', to: '' }
    );
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm print:hidden">
      <div className="flex flex-wrap items-center gap-1.5">
        {(Object.keys(PERIOD_LABEL) as PeriodPreset[]).map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={choice.preset === preset}
            onClick={() => pick(preset)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
              choice.preset === preset ? 'bg-[#286EF2] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {PERIOD_LABEL[preset]}
          </button>
        ))}
        {choice.preset === 'custom' && (
          <span className="flex flex-wrap items-center gap-1.5">
            <input
              type="date"
              aria-label="Dari tanggal"
              value={choice.from}
              max={choice.to || undefined}
              onChange={(e) => savePeriodChoice({ ...choice, from: e.target.value })}
              className={dateClass}
            />
            <span className="text-xs text-slate-400">s.d.</span>
            <input
              type="date"
              aria-label="Sampai tanggal"
              value={choice.to}
              min={choice.from || undefined}
              onChange={(e) => savePeriodChoice({ ...choice, to: e.target.value })}
              className={dateClass}
            />
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500">
        Periode: <b className="text-slate-800">{describeRange(periodRange(choice))}</b>
      </p>
    </div>
  );
}
