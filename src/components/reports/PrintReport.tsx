import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { ToastFn } from '@/components/common/feedback';
import { shareStore } from '@/lib/accountData';
import { formatNumber, formatRupiah, toIsoDate } from '@/lib/bookings';
import { downloadCsv } from '@/lib/csv';
import {
  REPORT_KINDS,
  buildReport,
  isEmptyReport,
  monthRange,
  spanLabel,
  weekRange,
  yearRange,
  type Column,
  type ReportKind,
  type ReportSpan,
} from '@/lib/reportDocument';
import { longDate } from '@/lib/reportPeriod';
import type { DestinationInfo, OperationalExpense } from '@/types/roles';
import type { Booking, TicketCategory, TicketItem } from '@/types/ticket';

type Props = {
  bookings: Booking[];
  tickets: TicketItem[];
  categories: TicketCategory[];
  expenses: OperationalExpense[];
  destination: DestinationInfo;
  userName: string;
  /** Pembagian hasil hanya untuk Manajer. */
  isManager: boolean;
  onToast: ToastFn;
};

const SPANS: Record<ReportSpan, string> = { week: 'Mingguan', month: 'Bulanan', year: 'Tahunan' };
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('id-ID', { month: 'long' }));

const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-500';
const inputClass =
  'mt-1 block rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-slate-800 focus:border-[#286EF2] focus:outline-none';

/** Ringkasan Keterangan/Nilai bukan daftar data, jadi tanpa nomor. */
const isNumbered = (columns: Column[]) => columns[0].label !== 'Keterangan';
const noClass = 'w-10 border border-slate-300 p-2 text-center print:px-2 print:py-0.5';

const format = (value: string | number, column: Column) =>
  typeof value !== 'number' ? value : column.kind === 'money' ? formatRupiah(value) : formatNumber(value);

export default function PrintReport({ bookings, tickets, categories, expenses, destination, userName, isManager, onToast }: Props) {
  const share = shareStore.use();
  const today = toIsoDate(new Date());
  const thisYear = Number(today.slice(0, 4));

  const [kind, setKind] = useState<ReportKind>('keuangan');
  const [span, setSpan] = useState<ReportSpan>('month');
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(Number(today.slice(5, 7)));
  const [year, setYear] = useState(thisYear);

  // Pembagian hasil diatur per bulan, jadi tidak ada versi mingguan.
  const activeSpan: ReportSpan = kind === 'bagi-hasil' && span === 'week' ? 'month' : span;
  const range =
    activeSpan === 'week' ? weekRange(day || today) : activeSpan === 'month' ? monthRange(year, month) : yearRange(year);
  const data = { bookings, tickets, categories, expenses, share };
  const sections = buildReport(kind, activeSpan, range, data);
  const empty = isEmptyReport(kind, range, data);
  const title = REPORT_KINDS.find((item) => item.id === kind)!.title;
  const periodText = spanLabel(activeSpan, range);

  const firstYear = Math.min(
    thisYear,
    ...bookings.map((b) => new Date(b.createdAt).getFullYear()),
    ...expenses.flatMap((e) => (e.isoDate ? [Number(e.isoDate.slice(0, 4))] : []))
  );
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => thisYear - i);

  const exportCsv = () => {
    const rows: (string | number)[][] = [[title], [destination.name], [periodText]];
    for (const section of sections) {
      rows.push([], [section.title], section.columns.map((c) => c.label), ...section.rows);
      if (section.total) rows.push(section.total);
    }
    downloadCsv(rows, `${kind}_${range.from}_${range.to}.csv`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card print:hidden">
        <div className="flex flex-wrap items-end gap-4">
          <label className={labelClass}>
            Jenis laporan
            <select value={kind} onChange={(e) => setKind(e.target.value as ReportKind)} className={inputClass}>
              {REPORT_KINDS.filter((item) => isManager || item.id !== 'bagi-hasil').map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>

          <div>
            <span className={labelClass}>Rentang</span>
            <div className="mt-1 flex gap-1.5">
              {(Object.keys(SPANS) as ReportSpan[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={activeSpan === item}
                  disabled={kind === 'bagi-hasil' && item === 'week'}
                  onClick={() => setSpan(item)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                    activeSpan === item ? 'bg-[#286EF2] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {SPANS[item]}
                </button>
              ))}
            </div>
          </div>

          {activeSpan === 'week' && (
            <label className={labelClass}>
              Tanggal dalam minggu
              <input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} className={inputClass} />
            </label>
          )}
          {activeSpan === 'month' && (
            <label className={labelClass}>
              Bulan
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={inputClass}>
                {MONTHS.map((name, index) => (
                  <option key={name} value={index + 1}>{name}</option>
                ))}
              </select>
            </label>
          )}
          {activeSpan !== 'week' && (
            <label className={labelClass}>
              Tahun
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputClass}>
                {years.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              window.print();
              onToast('Pilih printer atau "Simpan sebagai PDF" di jendela cetak.', 'info');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Printer className="h-4 w-4" />
            Cetak / Simpan PDF
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-[#286EF2]/40 px-5 py-2.5 text-sm font-bold text-[#286EF2] hover:bg-blue-50"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </button>
        </div>
      </div>

      <article className="report-print-root">
        <div className="rounded-3xl border border-slate-300 bg-white p-6 shadow-card sm:p-8 print:rounded-none print:border-none print:p-0 print:shadow-none">
          <div data-testid="kop" className="border-b-2 border-slate-900 pb-4 text-center print:pb-2">
            <h2 className="text-xl font-black uppercase tracking-wider text-slate-900">{destination.name || 'Destinasi Wisata'}</h2>
            <p className="text-xs font-semibold text-slate-600">
              {[destination.location, destination.contactPhone, destination.contactEmail].filter(Boolean).join(' • ')}
            </p>
            <p className="mt-2 text-sm font-black uppercase tracking-widest text-ocean-700">{title}</p>
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-slate-600">
            <p><b className="text-slate-900">Periode:</b> {periodText}</p>
            <p><b className="text-slate-900">Tanggal cetak:</b> {longDate(today)}</p>
          </div>

          {empty && (
            <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-800">
              Tidak ada transaksi pada periode ini.
            </p>
          )}

          {sections.map((section) => (
            <section key={section.title} className="mt-5 print:mt-3">
              <h3 className="mb-1.5 text-xs font-black uppercase tracking-wider text-slate-700">{section.title}</h3>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      {isNumbered(section.columns) && <th className={noClass}>No</th>}
                      {section.columns.map((column) => (
                        <th key={column.label} className={`border border-slate-300 p-2 print:px-2 print:py-0.5 ${column.kind ? 'text-right' : 'text-left'}`}>
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.length === 0 && (
                      <tr>
                        <td colSpan={section.columns.length + Number(isNumbered(section.columns))} className="border border-slate-300 p-2 text-center text-slate-400 print:py-1">
                          Tidak ada data.
                        </td>
                      </tr>
                    )}
                    {section.rows.map((row, i) => (
                      <tr key={i} className="break-inside-avoid">
                        {isNumbered(section.columns) && <td className={noClass}>{i + 1}</td>}
                        {row.map((value, c) => (
                          <td key={c} className={`border border-slate-300 p-2 print:px-2 print:py-0.5 ${section.columns[c].kind ? 'whitespace-nowrap text-right' : ''}`}>
                            {format(value, section.columns[c])}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {section.total && (
                      <tr className="break-inside-avoid bg-slate-50 font-black text-slate-900">
                        {isNumbered(section.columns) && <td className={noClass} />}
                        {section.total.map((value, c) => (
                          <td key={c} className={`border border-slate-300 p-2 print:px-2 print:py-0.5 ${section.columns[c].kind ? 'whitespace-nowrap text-right' : ''}`}>
                            {format(value, section.columns[c])}
                          </td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          <div className="mt-12 print:mt-6 flex break-inside-avoid justify-between px-6 text-center text-xs text-slate-700">
            {[
              ['Dibuat oleh,', userName],
              ['Disetujui oleh,', 'Manajer'],
            ].map(([top, name]) => (
              <div key={top}>
                <p>{top}</p>
                <p className="font-semibold text-slate-900">{name}</p>
                <div className="h-20 print:h-14" />
                <p className="font-bold text-slate-900">(.................................)</p>
              </div>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
