/**
 * Menyusun isi dokumen laporan (per jenis dan rentang) untuk cetak dan CSV.
 *
 * BACKEND: nantinya dokumen disusun server, misalnya
 * GET /api/web/v1/management-reports/documents/{jenis}?from=&to=&group=
 */
import { addDays, toIsoDate } from '@/lib/bookings';
import { bookingsInRange, expensesInRange, inRange, longDate, monthName, type Range } from '@/lib/reportPeriod';
import { countPeople } from '@/lib/stats';
import type { OperationalExpense, RevenueShareConfig } from '@/types/roles';
import type { Booking, PaymentMethod, TicketCategory, TicketItem } from '@/types/ticket';

export type ReportKind = 'keuangan' | 'penjualan' | 'kunjungan' | 'pengeluaran' | 'bagi-hasil' | 'kasir';
export type ReportSpan = 'week' | 'month' | 'year';

export const REPORT_KINDS: { id: ReportKind; label: string; title: string }[] = [
  { id: 'keuangan', label: 'Keuangan (laba rugi)', title: 'Laporan Keuangan' },
  { id: 'penjualan', label: 'Penjualan tiket', title: 'Laporan Penjualan Tiket' },
  { id: 'kunjungan', label: 'Kunjungan', title: 'Laporan Kunjungan' },
  { id: 'pengeluaran', label: 'Pengeluaran operasional', title: 'Laporan Pengeluaran Operasional' },
  { id: 'bagi-hasil', label: 'Pembagian hasil', title: 'Laporan Pembagian Hasil' },
  { id: 'kasir', label: 'Rekap kasir', title: 'Rekap Penjualan Loket per Petugas' },
];

export type Column = { label: string; kind?: 'money' | 'number' };
export type Section = {
  title: string;
  columns: Column[];
  rows: (string | number)[][];
  total?: (string | number)[];
};

export type ReportData = {
  bookings: Booking[];
  tickets: TicketItem[];
  categories: TicketCategory[];
  expenses: OperationalExpense[];
  share: RevenueShareConfig;
};

// ─── Rentang ──────────────────────────────────────────────────────────────

export function weekRange(day: string): Range {
  const weekday = (new Date(`${day}T00:00:00`).getDay() + 6) % 7; // Senin = 0
  const from = addDays(day, -weekday);
  return { from, to: addDays(from, 6) };
}

export function monthRange(year: number, month: number): Range {
  const pad = String(month).padStart(2, '0');
  return { from: `${year}-${pad}-01`, to: toIsoDate(new Date(year, month, 0)) };
}

export const yearRange = (year: number): Range => ({ from: `${year}-01-01`, to: `${year}-12-31` });

export function spanLabel(span: ReportSpan, range: Range): string {
  if (span === 'year') return `Tahun ${range.from.slice(0, 4)}`;
  if (span === 'month') return monthName(range.from.slice(0, 7));
  return `Minggu ${longDate(range.from)} s.d. ${longDate(range.to)}`;
}

// ─── Kelompok baris rincian ───────────────────────────────────────────────

type Bucket = { label: string; range: Range };

const dayName = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short' });

/** Mingguan: 7 hari. Bulanan: tiap hari. Tahunan: 12 bulan. */
function buckets(span: ReportSpan, range: Range): Bucket[] {
  if (span === 'year') {
    const year = Number(range.from.slice(0, 4));
    return Array.from({ length: 12 }, (_, i) => {
      const month = monthRange(year, i + 1);
      return { label: monthName(month.from.slice(0, 7)), range: month };
    });
  }
  const days: Bucket[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    days.push({ label: dayName(day), range: { from: day, to: day } });
  }
  return days;
}

// ─── Hitungan bersama ─────────────────────────────────────────────────────

const sum = <T>(list: T[], of: (item: T) => number) => list.reduce((total, item) => total + of(item), 0);
const revenueOf = (list: Booking[]) => sum(list, (b) => b.total);
const channelOf = (booking: Booking) => booking.channel ?? 'loket';
const ticketsOf = (booking: Booking) => sum(booking.items, (item) => item.quantity);

const entriesIn = (bookings: Booking[], range: Range) =>
  bookings
    .flatMap((booking) => booking.entries ?? [])
    .filter((entry) => entry.checkedInAt && inRange(toIsoDate(new Date(entry.checkedInAt)), range));

/** Nilai item setelah diskon transaksi dibagi proporsional, agar totalnya sama. */
const itemShares = (booking: Booking) => {
  const gross = sum(booking.items, (item) => item.unitPrice * item.quantity);
  return booking.items.map((item) => ({
    item,
    value: gross ? (item.unitPrice * item.quantity * booking.total) / gross : 0,
  }));
};

/** Rincian bulanan hanya menampilkan hari yang ada isinya. */
const keepRows = (span: ReportSpan, rows: (string | number)[][]) =>
  span === 'month' ? rows.filter((row) => row.slice(1).some((value) => value !== 0)) : rows;

const PERIOD_HEADING: Record<ReportSpan, string> = { week: 'Hari', month: 'Tanggal', year: 'Bulan' };

// ─── Dokumen ──────────────────────────────────────────────────────────────

export function buildReport(kind: ReportKind, span: ReportSpan, range: Range, data: ReportData): Section[] {
  const sales = bookingsInRange(data.bookings, range);
  const costs = [...expensesInRange(data.expenses, range)].sort((a, b) => (a.isoDate ?? '').localeCompare(b.isoDate ?? ''));
  const parts = buckets(span, range);
  const period: Column = { label: PERIOD_HEADING[span] };

  if (kind === 'keuangan') {
    const loket = revenueOf(sales.filter((b) => channelOf(b) === 'loket'));
    const online = revenueOf(sales.filter((b) => channelOf(b) === 'online'));
    const categories = [...new Set(costs.map((item) => item.category))];
    const spent = sum(costs, (item) => item.amount);
    return [
      {
        title: 'Ringkasan laba rugi',
        columns: [{ label: 'Keterangan' }, { label: 'Nilai', kind: 'money' }],
        rows: [
          ['Penjualan loket', loket],
          ['Penjualan online', online],
          ['Total pendapatan', loket + online],
          ...categories.map((category) => [
            `Pengeluaran: ${category}`,
            sum(costs.filter((item) => item.category === category), (item) => item.amount),
          ]),
          ['Total pengeluaran', spent],
        ],
        total: ['Laba bersih', loket + online - spent],
      },
      {
        title: 'Rincian per periode',
        columns: [period, { label: 'Pendapatan', kind: 'money' }, { label: 'Pengeluaran', kind: 'money' }, { label: 'Laba', kind: 'money' }],
        rows: keepRows(
          span,
          parts.map((part) => {
            const income = revenueOf(bookingsInRange(sales, part.range));
            const cost = sum(expensesInRange(costs, part.range), (item) => item.amount);
            return [part.label, income, cost, income - cost];
          })
        ),
        total: ['Total', loket + online, spent, loket + online - spent],
      },
    ];
  }

  if (kind === 'penjualan') {
    const byTicket = new Map<string, { name: string; loketQty: number; loket: number; onlineQty: number; online: number }>();
    for (const booking of sales) {
      for (const { item, value } of itemShares(booking)) {
        const row = byTicket.get(item.ticketTypeId) ?? { name: item.name, loketQty: 0, loket: 0, onlineQty: 0, online: 0 };
        if (channelOf(booking) === 'online') {
          row.onlineQty += item.quantity;
          row.online += value;
        } else {
          row.loketQty += item.quantity;
          row.loket += value;
        }
        byTicket.set(item.ticketTypeId, row);
      }
    }
    const list = [...byTicket.values()].sort((a, b) => b.loket + b.online - (a.loket + a.online));
    return [
      {
        title: 'Per jenis tiket dan saluran',
        columns: [
          { label: 'Jenis tiket' },
          { label: 'Loket', kind: 'number' },
          { label: 'Nilai loket', kind: 'money' },
          { label: 'Online', kind: 'number' },
          { label: 'Nilai online', kind: 'money' },
          { label: 'Total', kind: 'money' },
        ],
        rows: list.map((row) => [row.name, row.loketQty, Math.round(row.loket), row.onlineQty, Math.round(row.online), Math.round(row.loket + row.online)]),
        total: [
          'Total',
          sum(list, (r) => r.loketQty),
          Math.round(sum(list, (r) => r.loket)),
          sum(list, (r) => r.onlineQty),
          Math.round(sum(list, (r) => r.online)),
          revenueOf(sales),
        ],
      },
      {
        title: 'Rincian per periode',
        columns: [period, { label: 'Transaksi', kind: 'number' }, { label: 'Tiket', kind: 'number' }, { label: 'Nilai', kind: 'money' }],
        rows: keepRows(
          span,
          parts.map((part) => {
            const list = bookingsInRange(sales, part.range);
            return [part.label, list.length, sum(list, ticketsOf), revenueOf(list)];
          })
        ),
        total: ['Total', sales.length, sum(sales, ticketsOf), revenueOf(sales)],
      },
    ];
  }

  if (kind === 'kunjungan') {
    const categoryOf = new Map(data.tickets.map((ticket) => [ticket.id, ticket.categoryId]));
    const totals = new Map<string, { sold: number; entered: number }>();
    const bump = (ticketId: string, key: 'sold' | 'entered', people: number) => {
      const id = categoryOf.get(ticketId) ?? 'lainnya';
      const row = totals.get(id) ?? { sold: 0, entered: 0 };
      row[key] += people;
      totals.set(id, row);
    };
    for (const booking of sales) {
      for (const item of booking.items) bump(item.ticketTypeId, 'sold', item.quantity * (item.peoplePerTicket ?? 1));
    }
    const entered = entriesIn(data.bookings, range);
    for (const entry of entered) bump(entry.ticketTypeId, 'entered', entry.peopleCount);
    const sold = sum(sales, countPeople);
    const inside = sum(entered, (e) => e.peopleCount);
    const columns: Column[] = [{ label: 'Tiket terjual (orang)', kind: 'number' }, { label: 'Pengunjung masuk', kind: 'number' }];
    return [
      {
        title: 'Per kategori tiket',
        columns: [{ label: 'Kategori' }, ...columns],
        rows: [...totals.entries()]
          .sort((a, b) => b[1].sold - a[1].sold)
          .map(([id, row]) => [data.categories.find((c) => c.id === id)?.name ?? 'Kategori dihapus', row.sold, row.entered]),
        total: ['Total', sold, inside],
      },
      {
        title: 'Rincian per periode',
        columns: [period, ...columns],
        rows: keepRows(
          span,
          parts.map((part) => [
            part.label,
            sum(bookingsInRange(sales, part.range), countPeople),
            sum(entriesIn(data.bookings, part.range), (e) => e.peopleCount),
          ])
        ),
        total: ['Total', sold, inside],
      },
    ];
  }

  if (kind === 'pengeluaran') {
    const spent = sum(costs, (item) => item.amount);
    const categories = [...new Set(costs.map((item) => item.category))];
    return [
      {
        title: 'Daftar pengeluaran',
        columns: [{ label: 'Tanggal' }, { label: 'Kategori' }, { label: 'Keterangan' }, { label: 'Pencatat' }, { label: 'Nominal', kind: 'money' }],
        rows: costs.map((item) => [item.date, item.category, item.description, item.approvedBy, item.amount]),
        total: ['Total', '', '', '', spent],
      },
      {
        title: 'Subtotal per kategori',
        columns: [{ label: 'Kategori' }, { label: 'Nominal', kind: 'money' }],
        rows: categories.map((category) => [category, sum(costs.filter((i) => i.category === category), (i) => i.amount)]),
        total: ['Total', spent],
      },
    ];
  }

  if (kind === 'bagi-hasil') {
    // Dihitung per bulan lalu dijumlahkan, sama dengan halaman Pembagian Hasil.
    const months =
      span === 'year'
        ? parts.map((part) => part.range)
        : [range];
    const bases = months.map((month) => {
      const income = revenueOf(bookingsInRange(data.bookings, month));
      const cost = sum(expensesInRange(data.expenses, month), (item) => item.amount);
      return Math.max(0, data.share.basis === 'bersih' ? income - cost : income);
    });
    const base = bases.reduce((a, b) => a + b, 0);
    const rows = data.share.recipients.map((recipient) => {
      const amount = sum(bases, (value) => Math.round((value * recipient.sharePercentage) / 100));
      const transferred = sum(months, (month) => data.share.transfers[month.from.slice(0, 7)]?.[recipient.id]?.amount ?? 0);
      return [recipient.entity, `${recipient.sharePercentage}%`, amount, transferred, amount - transferred];
    });
    return [
      {
        title: `Dasar: ${data.share.basis === 'bersih' ? 'laba bersih' : 'pendapatan kotor'} (Rp ${base.toLocaleString('id-ID')})`,
        columns: [
          { label: 'Penerima' },
          { label: 'Porsi' },
          { label: 'Hak', kind: 'money' },
          { label: 'Sudah ditransfer', kind: 'money' },
          { label: 'Selisih', kind: 'money' },
        ],
        rows,
        total: [
          'Total',
          `${sum(data.share.recipients, (r) => r.sharePercentage)}%`,
          sum(rows, (row) => Number(row[2])),
          sum(rows, (row) => Number(row[3])),
          sum(rows, (row) => Number(row[4])),
        ],
      },
    ];
  }

  // Rekap kasir: hanya penjualan loket, karena uang online tidak masuk kas.
  const counter = sales.filter((b) => channelOf(b) === 'loket');
  const methods: PaymentMethod[] = ['cash', 'qris', 'ewallet', 'transfer'];
  const paid = (list: Booking[], method: PaymentMethod) => revenueOf(list.filter((b) => b.paymentMethod === method));
  const columns: Column[] = [
    { label: 'Transaksi', kind: 'number' },
    { label: 'Tunai', kind: 'money' },
    { label: 'QRIS', kind: 'money' },
    { label: 'E-wallet', kind: 'money' },
    { label: 'Transfer', kind: 'money' },
    { label: 'Total', kind: 'money' },
  ];
  const line = (label: string, list: Booking[]) => [label, list.length, ...methods.map((m) => paid(list, m)), revenueOf(list)];
  const cashiers = [...new Set(counter.map((b) => b.cashierName ?? 'Tanpa nama'))];
  return [
    {
      title: 'Per petugas',
      columns: [{ label: 'Petugas' }, ...columns],
      rows: cashiers.map((name) => line(name, counter.filter((b) => (b.cashierName ?? 'Tanpa nama') === name))),
      total: line('Total', counter),
    },
    {
      title: 'Rincian per periode',
      columns: [period, ...columns],
      rows: keepRows(span, parts.map((part) => line(part.label, bookingsInRange(counter, part.range)))),
      total: line('Total', counter),
    },
  ];
}

export function isEmptyReport(kind: ReportKind, range: Range, data: ReportData): boolean {
  const noSales = bookingsInRange(data.bookings, range).length === 0;
  const noCosts = expensesInRange(data.expenses, range).length === 0;
  if (kind === 'pengeluaran') return noCosts;
  if (kind === 'keuangan' || kind === 'bagi-hasil') return noSales && noCosts;
  if (kind === 'kunjungan') return noSales && entriesIn(data.bookings, range).length === 0;
  return noSales;
}
