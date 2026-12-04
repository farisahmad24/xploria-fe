import { useEffect, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import { formatNumber, formatRupiah, formatVisitDate, toIsoDate } from '@/lib/bookings';
import { downloadCsv } from '@/lib/csv';
import { countPeople } from '@/lib/stats';
import type { Booking, SalesChannel } from '@/types/ticket';

// BACKEND: GET /api/web/v1/management-reports/tickets?from=&to=&channel=&search=&page=
// dan ekspor CSV dari server agar tidak dibatasi halaman.

const CHANNEL_LABEL: Record<SalesChannel, string> = { loket: 'Loket', online: 'Online' };

const channelOf = (booking: Booking): SalesChannel => booking.channel ?? 'loket';
const sum = (list: Booking[]) => list.reduce((total, booking) => total + booking.total, 0);
const statusLabel = (booking: Booking) => (booking.status === 'validated' ? 'Sudah masuk' : 'Belum masuk');
const itemsText = (booking: Booking) => booking.items.map((item) => `${item.name} x${item.quantity}`).join(', ');

const exportSales = (list: Booking[], fileName: string) =>
  downloadCsv(
    [
      ['Tanggal bayar', 'Kode tiket', 'Nama pengunjung', 'Tanggal kunjungan', 'Saluran', 'Tiket', 'Orang', 'Status', 'Total'],
      ...list.map((b) => [
        toIsoDate(new Date(b.createdAt)),
        b.code,
        b.visitorName,
        b.visitDate,
        CHANNEL_LABEL[channelOf(b)],
        itemsText(b),
        countPeople(b),
        statusLabel(b),
        b.total,
      ]),
    ],
    fileName
  );

/** Beri `key` sesuai periode agar halaman kembali ke 1 saat periode berganti. */
export default function TicketSalesSection({
  bookings,
  fileName,
  canExport = true,
}: {
  bookings: Booking[];
  fileName: string;
  canExport?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState<'all' | SalesChannel>('all');
  const [detail, setDetail] = useState<Booking | null>(null);

  const term = query.trim().toLowerCase();
  const shown = bookings
    .filter(
      (b) =>
        (channel === 'all' || channelOf(b) === channel) &&
        (!term || `${b.code} ${b.visitorName}`.toLowerCase().includes(term))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const table = useTablePager(shown, `${term}|${channel}`);

  return (
    <div className="overflow-hidden rounded-3xl border border-ocean-100 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-ocean-100 p-5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode tiket atau nama"
            aria-label="Cari transaksi"
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-[#286EF2] focus:outline-none"
          />
        </div>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value as 'all' | SalesChannel)}
          aria-label="Saring saluran"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
        >
          <option value="all">Loket & Online</option>
          <option value="loket">Loket</option>
          <option value="online">Online</option>
        </select>
        <TableSize {...table.pager} />
        {canExport && (
          <button
            type="button"
            disabled={shown.length === 0}
            onClick={() => exportSales(shown, fileName)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#286EF2]/40 px-4 py-2 text-sm font-bold text-[#286EF2] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-ocean-50/70 text-xs font-semibold uppercase tracking-wider text-ocean-800">
            <tr>
              <th className="w-12 px-3 py-3 text-center">No</th>
              {['Kode Tiket', 'Nama', 'Kunjungan', 'Tiket', 'Total'].map((title) => (
                <th key={title} className={`px-4 py-3 ${title === 'Total' ? 'text-right' : ''}`}>{title}</th>
              ))}
              <th className="w-28 px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-slate-400">Tidak ada transaksi.</td>
              </tr>
            )}
            {table.rows.map((b, index) => (
              <tr key={b.id} className="hover:bg-ocean-50/30">
                <td className="w-12 px-3 py-3 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                <td className="px-4 py-3 font-mono font-bold text-ocean-700">{b.code}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{b.visitorName}</td>
                <td className="whitespace-nowrap px-4 py-3">{b.visitDate}</td>
                <td className="px-4 py-3 text-xs">{itemsText(b)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">{formatRupiah(b.total)}</td>
                <td className="w-28 px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => setDetail(b)}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#286EF2] transition hover:bg-blue-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detail
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-ocean-200 bg-ocean-50 font-bold text-slate-900">
            <tr>
              <td colSpan={5} className="px-4 py-3">Total {formatNumber(shown.length)} transaksi</td>
              <td className="whitespace-nowrap px-4 py-3 text-right text-ocean-900">{formatRupiah(sum(shown))}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <TablePager {...table.pager} />

      {detail && <SaleDetail booking={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function SaleDetail({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const paidAt = new Date(booking.createdAt);
  const entered = booking.status === 'validated';
  const rows: [string, string][] = [
    ['Nama', `${booking.visitorName}${booking.phone ? ` (${booking.phone})` : ''}`],
    ['Dibayar', `${paidAt.toLocaleDateString('id-ID', { dateStyle: 'long' })}, ${paidAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`],
    ['Kunjungan', formatVisitDate(booking.visitDate)],
    ['Saluran', CHANNEL_LABEL[channelOf(booking)]],
    ['Jumlah orang', `${formatNumber(countPeople(booking))} orang`],
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="animate-fadeIn fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Detail penjualan tiket"
        className="animate-scaleUp relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-900">Detail Penjualan</h3>
            <p className="mt-0.5 font-mono text-xs font-bold text-ocean-700">{booking.code}</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Tutup" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <span
          className={`mt-4 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
            entered ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {statusLabel(booking)}
        </span>

        <dl className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-right font-semibold text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">Tiket</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {booking.items.map((item, index) => (
            <li key={`${item.ticketTypeId}-${index}`} className="flex justify-between gap-4">
              <span className="text-slate-700">{item.name}</span>
              <span className="whitespace-nowrap font-semibold text-slate-800">x{item.quantity}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-ocean-50 px-4 py-3">
          <span className="text-sm font-bold text-slate-600">Total</span>
          <span className="text-lg font-black text-ocean-900">{formatRupiah(booking.total)}</span>
        </div>
      </div>
    </div>
  );
}
