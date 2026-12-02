import { Coins, Receipt, Ticket, Users, Wallet, type LucideIcon } from 'lucide-react';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import PeriodFilter from '@/components/reports/PeriodFilter';
import PrintReport from '@/components/reports/PrintReport';
import RevenueShareSection from '@/components/reports/RevenueShareSection';
import TicketSalesSection from '@/components/reports/TicketSalesSection';
import { formatNumber, formatRupiah } from '@/lib/bookings';
import {
  bookingsInRange,
  describeRange,
  expensesInRange,
  fullMonth,
  periodRange,
  usePeriodChoice,
  visitorsInRange,
} from '@/lib/reportPeriod';
import { buildCategoryStats, countPeople } from '@/lib/stats';
import type { OperationalExpense, DestinationInfo } from '@/types/roles';
import type { Booking, TicketCategory, TicketItem } from '@/types/ticket';

export type ReportTabType = 'visitors-cat' | 'finance' | 'print' | 'revenue-sharing' | 'tickets';

type ReportsViewProps = {
  activeTab: ReportTabType;
  bookings: Booking[];
  tickets: TicketItem[];
  categories: TicketCategory[];
  expenses: OperationalExpense[];
  destination: DestinationInfo;
  userName: string;
  isManager: boolean;
  /** Pelihat saja: tanpa cetak dan ekspor. */
  readOnly?: boolean;
  onToast: ToastFn;
};

const TITLES: Record<ReportTabType, string> = {
  'visitors-cat': 'Kunjungan Berdasarkan Kategori Pengunjung',
  finance: 'Laporan Keuangan & Pendapatan',
  print: 'Cetak Laporan Keuangan',
  'revenue-sharing': 'Pembagian Hasil Pendapatan Wisata',
  tickets: 'Laporan & Rekap Penjualan Tiket',
};

type Card = { label: string; value: string; note: string; Icon: LucideIcon; tone: string };

const TONE = {
  orange: 'from-[#FFA66E] via-[#FFC283] to-[#FFE49C]',
  purple: 'from-[#C49CF2] via-[#DDA6EE] to-[#F6C6EC]',
  pink: 'from-[#FFA3B8] via-[#FFC0CE] to-[#FFE0E8]',
  green: 'from-[#7EE3A4] via-[#B4EFA0] to-[#D8F79E]',
};

export default function ReportsView({
  activeTab,
  bookings,
  tickets,
  categories,
  expenses,
  destination,
  userName,
  isManager,
  readOnly = false,
  onToast,
}: ReportsViewProps) {
  const choice = usePeriodChoice();
  const range = periodRange(choice);
  const periodText = describeRange(range);

  const sales = bookingsInRange(bookings, range);
  const costs = [...expensesInRange(expenses, range)].sort((a, b) => (a.isoDate ?? '').localeCompare(b.isoDate ?? ''));
  const categoryStats = buildCategoryStats(sales, tickets, categories);

  // Baris pertama buku kas adalah total penjualan tiket (null), sisanya pengeluaran.
  const ledger = useTablePager([null, ...costs], `${range.from}|${range.to}`);

  const totalRevenue = sales.reduce((sum, b) => sum + b.total, 0);
  const totalExpenses = costs.reduce((sum, exp) => sum + exp.amount, 0);
  const netIncome = totalRevenue - totalExpenses;
  const soldPeople = sales.reduce((sum, b) => sum + countPeople(b), 0);
  const enteredPeople = visitorsInRange(bookings, range);
  const revenueOf = (channel: 'loket' | 'online') =>
    sales.filter((b) => (b.channel ?? 'loket') === channel).reduce((sum, b) => sum + b.total, 0);

  const card = (label: string, value: string, note: string, Icon: LucideIcon, tone: string): Card => ({ label, value, note, Icon, tone });
  const revenueCard = card('Pendapatan Tiket', formatRupiah(totalRevenue), `${formatNumber(sales.length)} transaksi`, Wallet, TONE.purple);
  const soldCard = card('Tiket Terjual', `${formatNumber(soldPeople)} Orang`, 'Dari transaksi di periode ini', Ticket, TONE.orange);
  const expenseCard = card('Biaya Operasional', formatRupiah(totalExpenses), `${costs.length} catatan`, Receipt, TONE.pink);
  const netCard = card('Laba Bersih', formatRupiah(netIncome), 'Pendapatan dikurangi biaya', Coins, TONE.green);

  const cards: Record<ReportTabType, Card[]> = {
    'visitors-cat': [
      soldCard,
      card('Pengunjung Masuk', `${formatNumber(enteredPeople)} Orang`, 'Dipindai di gerbang', Users, TONE.green),
      revenueCard,
    ],
    finance: [revenueCard, expenseCard, netCard],
    tickets: [
      revenueCard,
      soldCard,
      card('Penjualan Loket', formatRupiah(revenueOf('loket')), 'Dibayar di tempat', Receipt, TONE.pink),
      card('Penjualan Online', formatRupiah(revenueOf('online')), 'Dibayar lewat aplikasi', Coins, TONE.green),
    ],
    'revenue-sharing': [revenueCard, expenseCard, netCard],
    print: [],
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl tracking-tight">{TITLES[activeTab]}</h1>
          <p className="text-sm text-slate-500">Data analitik terintegrasi untuk evaluasi kinerja dan akuntabilitas wisata.</p>
        </div>      </div>

      {activeTab !== 'print' && <PeriodFilter choice={choice} />}

      {cards[activeTab].length > 0 && (
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 print:hidden ${cards[activeTab].length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {cards[activeTab].map(({ label, value, note, Icon, tone }) => (
            <div key={label} data-testid="kartu" className={`rounded-2xl bg-gradient-to-br p-5 text-slate-900 shadow-card ${tone}`}>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">{label}</p>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/50 text-slate-800">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-1 text-2xl font-black text-slate-900">{value}</p>
              <p className="mt-1 text-xs font-semibold text-slate-700">{note}</p>
            </div>
          ))}
        </div>
      )}

      {/* VIEW: Visitors by Category */}
      {activeTab === 'visitors-cat' && (
        <div className="flex flex-col gap-6">
          <div className="overflow-hidden rounded-3xl border border-ocean-100 bg-white shadow-card">
            <div className="border-b border-ocean-100 p-6">
              <h3 className="text-lg font-bold text-slate-900">Distribusi Kunjungan Berdasarkan Kategori</h3>
              <p className="text-sm text-slate-500">Rincian volume pengunjung dan kontribusi omset per kategori tiket.</p>
            </div>
            {/* Column header stripe â€” same look as thead bg-ocean-50/70 on other tabs */}
            <div className="bg-ocean-50/70 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-ocean-800">
              <div className="flex items-center justify-between">
                <span className="flex gap-4">
                  <span className="w-6 text-center">No</span>
                  <span>Kategori Pengunjung</span>
                </span>
                <div className="flex items-center gap-8 pr-1">
                  <span>Jumlah</span>
                  <span>Pendapatan</span>
                  <span>Porsi</span>
                </div>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {categoryStats.length === 0 && (
                <p className="px-6 py-12 text-center text-sm text-slate-400">Belum ada tiket terjual di periode ini.</p>
              )}
              {categoryStats.map((item, index) => (
                <div key={item.id} className="flex flex-col gap-2 px-6 py-5 hover:bg-ocean-50/30">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-4">
                      <span className="w-6 text-center font-mono text-xs text-slate-400">{index + 1}</span>
                      <span className="font-semibold text-slate-800">{item.name}</span>
                    </span>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="font-bold text-slate-900">{formatNumber(item.count)} Orang</span>
                      <span className="text-slate-400">|</span>
                      <span className="font-semibold text-ocean-700">{formatRupiah(item.revenue)}</span>
                      <span className="rounded-full bg-ocean-50 px-2 py-0.5 font-bold text-ocean-600">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                  {/* Progress Bar */}
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {/* Footer total — sama seperti tfoot di tab lain */}
            <div className="border-t-2 border-ocean-200 bg-ocean-50 px-6 py-4 font-bold text-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-base">Total Tiket Terjual</span>
                <div className="flex items-center gap-6 text-sm">
                  <span className="text-ocean-800">{formatNumber(soldPeople)} Orang</span>
                  <span className="text-lg text-ocean-900">{formatRupiah(categoryStats.reduce((s, i) => s + i.revenue, 0))}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: Financial Report */}
      {activeTab === 'finance' && (
        <div className="flex flex-col gap-6">
          <div className="overflow-hidden rounded-3xl border border-ocean-100 bg-white shadow-card">
            <div className="flex flex-col gap-3 border-b border-ocean-100 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Buku Laporan Arus Keuangan</h3>
                <p className="text-sm text-slate-500">Rekapitulasi pemasukan tiket dan beban operasional destinasi wisata.</p>
              </div>
              <TableSize {...ledger.pager} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-ocean-50/70 text-xs font-semibold uppercase tracking-wider text-ocean-800">
                  <tr>
                    <th className="w-12 px-4 py-4 text-center">No</th>
                    <th className="px-6 py-4">Tanggal</th>
                    <th className="px-6 py-4">Keterangan / Transaksi</th>
                    <th className="px-6 py-4">Jenis</th>
                    <th className="px-6 py-4 text-right">Debit (Masuk)</th>
                    <th className="px-6 py-4 text-right">Kredit (Keluar)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledger.rows.map((exp, index) =>
                    exp === null ? (
                      <tr key="penjualan-tiket" className="hover:bg-ocean-50/30">
                        <td className="w-12 px-4 py-4 text-center font-mono text-xs text-slate-400">{ledger.start + index + 1}</td>
                        <td className="px-6 py-4 text-xs font-semibold text-ocean-600">{periodText}</td>
                        <td className="px-6 py-4 font-medium text-slate-800">
                          Total Penjualan Tiket Masuk Destinasi (Semua Kategori)
                        </td>
                        <td className="px-6 py-4">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            Pemasukan
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-emerald-600">{formatRupiah(totalRevenue)}</td>
                        <td className="px-6 py-4 text-right text-slate-400">-</td>
                      </tr>
                    ) : (
                      <tr key={exp.id} className="hover:bg-ocean-50/30">
                        <td className="w-12 px-4 py-4 text-center font-mono text-xs text-slate-400">{ledger.start + index + 1}</td>
                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-500">{exp.date}</td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-800">{exp.category}</p>
                          <p className="text-xs text-slate-400">{exp.description}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                            Beban Operasional
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-slate-400">-</td>
                        <td className="px-6 py-4 text-right font-bold text-rose-600">{formatRupiah(exp.amount)}</td>
                      </tr>
                    )
                  )}
                </tbody>
                <tfoot className="border-t-2 border-ocean-200 bg-ocean-50 font-bold text-slate-900">
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-base">
                      Saldo Bersih / Laba Wisata
                    </td>
                    <td colSpan={2} className="px-6 py-4 text-right text-lg text-ocean-800">
                      {formatRupiah(netIncome)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <TablePager {...ledger.pager} />
          </div>
        </div>
      )}

      {activeTab === 'revenue-sharing' && (
        <RevenueShareSection revenue={totalRevenue} netIncome={netIncome} month={fullMonth(range)} onToast={onToast} />
      )}

      {activeTab === 'tickets' && (
        <TicketSalesSection
          key={`${range.from}-${range.to}`}
          bookings={sales}
          canExport={!readOnly}
          fileName={`penjualan-tiket_${range.from || 'awal'}_${range.to || 'sekarang'}.csv`}
        />
      )}

      {activeTab === 'print' && !readOnly && (
        <PrintReport
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          expenses={expenses}
          destination={destination}
          userName={userName}
          isManager={isManager}
          onToast={onToast}
        />
      )}

    </div>
  );
}

