import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { formatNumber, formatRupiah, toIsoDate } from '@/lib/bookings';
import { downloadCsv } from '@/lib/csv';
import { countPeople } from '@/lib/stats';
import type { Booking, SalesChannel } from '@/types/ticket';

// BACKEND: GET /api/web/v1/management-reports/tickets?from=&to=&channel=&search=&page=
// dan ekspor CSV dari server agar tidak dibatasi halaman.

const PAGE_SIZE = 20;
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
  const [page, setPage] = useState(1);

  const term = query.trim().toLowerCase();
  const shown = bookings
    .filter(
      (b) =>
        (channel === 'all' || channelOf(b) === channel) &&
        (!term || `${b.code} ${b.visitorName}`.toLowerCase().includes(term))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="overflow-hidden rounded-3xl border border-ocean-100 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-ocean-100 p-5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode tiket atau nama"
            aria-label="Cari transaksi"
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-[#286EF2] focus:outline-none"
          />
        </div>
        <select
          value={channel}
          onChange={(e) => {
            setChannel(e.target.value as 'all' | SalesChannel);
            setPage(1);
          }}
          aria-label="Saring saluran"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
        >
          <option value="all">Loket & Online</option>
          <option value="loket">Loket</option>
          <option value="online">Online</option>
        </select>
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
              {['Dibayar', 'Kode Tiket', 'Nama', 'Kunjungan', 'Saluran', 'Tiket', 'Status', 'Total'].map((title) => (
                <th key={title} className="px-4 py-3">{title}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-400">Tidak ada transaksi.</td>
              </tr>
            )}
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-ocean-50/30">
                <td className="whitespace-nowrap px-4 py-3">{new Date(b.createdAt).toLocaleDateString('id-ID')}</td>
                <td className="px-4 py-3 font-mono font-bold text-ocean-700">{b.code}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{b.visitorName}</td>
                <td className="whitespace-nowrap px-4 py-3">{b.visitDate}</td>
                <td className="px-4 py-3">{CHANNEL_LABEL[channelOf(b)]}</td>
                <td className="px-4 py-3 text-xs">{itemsText(b)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold">{statusLabel(b)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">{formatRupiah(b.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-ocean-200 bg-ocean-50 font-bold text-slate-900">
            <tr>
              <td colSpan={7} className="px-4 py-3">Total {formatNumber(shown.length)} transaksi</td>
              <td className="whitespace-nowrap px-4 py-3 text-right text-ocean-900">{formatRupiah(sum(shown))}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 px-5 py-3 text-xs text-slate-500">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">
            Sebelumnya
          </button>
          <span>Halaman {current} dari {pages}</span>
          <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
