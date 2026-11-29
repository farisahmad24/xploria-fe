/**
 * Semua angka dashboard dan laporan dihitung di sini dari data transaksi yang sama.
 * BACKEND: nantinya angka ini dikirim API; hanya transaksi lunas yang dihitung.
 */
import { addDays, formatNumber, formatRupiah, toIsoDate } from '@/lib/bookings';
import type { StatItem } from '@/data/dashboardData';
import type { VisitorCategoryStat } from '@/types/roles';
import type { Booking, TicketCategory, TicketItem } from '@/types/ticket';

export const countUnits = (booking: Booking) => booking.items.reduce((sum, item) => sum + item.quantity, 0);

export const countPeople = (booking: Booking) =>
  booking.items.reduce((sum, item) => sum + item.quantity * (item.peoplePerTicket ?? 1), 0);

const localDay = (iso: string) => toIsoDate(new Date(iso));

/** Transaksi yang dibayar pada hari tertentu. */
export const bookingsPaidOn = (bookings: Booking[], day: string) =>
  bookings.filter((booking) => localDay(booking.createdAt) === day);

/** Tiket (QR) yang masuk gerbang pada hari tertentu. */
const checkInsOn = (bookings: Booking[], day: string) =>
  bookings.flatMap((booking) =>
    (booking.entries ?? []).filter((entry) => entry.checkedInAt && localDay(entry.checkedInAt) === day)
  );

const lastDays = (count: number, now: Date) =>
  Array.from({ length: count }, (_, i) => addDays(toIsoDate(now), i - count + 1));

export function buildDashboardStats(bookings: Booking[], now = new Date()): StatItem[] {
  const days = lastDays(7, now);
  const metrics: { id: StatItem['id']; label: string; of: (day: string) => number; money?: boolean }[] = [
    { id: 'tickets', label: 'Tiket Terjual Hari Ini', of: (day) => bookingsPaidOn(bookings, day).reduce((s, b) => s + countUnits(b), 0) },
    { id: 'validated', label: 'Tiket Masuk Hari Ini', of: (day) => checkInsOn(bookings, day).length },
    { id: 'visitors', label: 'Pengunjung Hari Ini', of: (day) => checkInsOn(bookings, day).reduce((s, e) => s + e.peopleCount, 0) },
    { id: 'revenue', label: 'Pendapatan Hari Ini', of: (day) => bookingsPaidOn(bookings, day).reduce((s, b) => s + b.total, 0), money: true },
  ];

  return metrics.map(({ id, label, of, money }) => {
    const spark = days.map(of);
    const today = spark[spark.length - 1];
    const yesterday = spark[spark.length - 2];
    const diff = yesterday ? Math.round(((today - yesterday) / yesterday) * 100) : null;
    return {
      id,
      label,
      value: money ? formatRupiah(today) : formatNumber(today),
      change: diff === null ? 'Belum ada pembanding' : `${diff >= 0 ? '+' : ''}${diff}% dari kemarin`,
      spark,
    };
  });
}

/** Jumlah pengunjung masuk per hari. */
export function buildVisitorSeries(bookings: Booking[], count: number, now = new Date()) {
  const days = lastDays(count, now);
  return {
    labels: days.map((day) => {
      const date = new Date(`${day}T00:00:00`);
      return count <= 7 ? date.toLocaleDateString('id-ID', { weekday: 'short' }) : String(date.getDate());
    }),
    values: days.map((day) => checkInsOn(bookings, day).reduce((s, e) => s + e.peopleCount, 0)),
  };
}

const BAR_COLORS = ['bg-ocean-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-indigo-500'];

/** Pengunjung dan omzet per kategori. Diskon transaksi dibagi proporsional agar totalnya sama. */
export function buildCategoryStats(
  bookings: Booking[],
  tickets: TicketItem[],
  categories: TicketCategory[]
): VisitorCategoryStat[] {
  const categoryOf = new Map(tickets.map((ticket) => [ticket.id, ticket.categoryId]));
  const totals = new Map<string, { count: number; revenue: number }>();

  for (const booking of bookings) {
    const gross = booking.items.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
    for (const item of booking.items) {
      const id = categoryOf.get(item.ticketTypeId) ?? 'lainnya';
      const entry = totals.get(id) ?? { count: 0, revenue: 0 };
      entry.count += item.quantity * (item.peoplePerTicket ?? 1);
      entry.revenue += gross ? (item.unitPrice * item.quantity * booking.total) / gross : 0;
      totals.set(id, entry);
    }
  }

  const people = [...totals.values()].reduce((s, entry) => s + entry.count, 0);
  return [...totals.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .map(([id, entry], index) => ({
      id,
      name: categories.find((category) => category.id === id)?.name ?? 'Kategori dihapus',
      count: entry.count,
      revenue: Math.round(entry.revenue),
      percentage: people ? Math.round((entry.count / people) * 100) : 0,
      color: BAR_COLORS[index % BAR_COLORS.length],
    }));
}
