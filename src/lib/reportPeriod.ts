import { addDays, toIsoDate } from '@/lib/bookings';
import { useStoredValue, writeStored } from '@/lib/localStore';
import type { Booking } from '@/types/ticket';
import type { OperationalExpense } from '@/types/roles';

// BACKEND: periode dikirim sebagai ?from=YYYY-MM-DD&to=YYYY-MM-DD ke endpoint laporan.
// Pendapatan memakai tanggal bayar (WIB), pengeluaran memakai tanggal pengeluaran.

export type PeriodPreset = 'today' | 'week' | 'month' | 'all' | 'custom';
export type PeriodChoice = { preset: PeriodPreset; from: string; to: string };
/** String kosong berarti tidak dibatasi. */
export type Range = { from: string; to: string };

export const PERIOD_LABEL: Record<PeriodPreset, string> = {
  today: 'Hari ini',
  week: '7 hari',
  month: 'Bulan ini',
  all: 'Semua',
  custom: 'Pilih tanggal',
};

const KEY = 'xploria:report-period';
const DEFAULT_CHOICE: PeriodChoice = { preset: 'month', from: '', to: '' };

export const usePeriodChoice = () => useStoredValue<PeriodChoice>(KEY, DEFAULT_CHOICE);
export const savePeriodChoice = (choice: PeriodChoice) => writeStored(KEY, choice);

const lastDayOfMonth = (iso: string) => {
  const [year, month] = iso.split('-').map(Number);
  return toIsoDate(new Date(year, month, 0));
};

export function periodRange(choice: PeriodChoice, now = new Date()): Range {
  const today = toIsoDate(now);
  if (choice.preset === 'today') return { from: today, to: today };
  if (choice.preset === 'week') return { from: addDays(today, -6), to: today };
  if (choice.preset === 'month') {
    const from = `${today.slice(0, 7)}-01`;
    return { from, to: lastDayOfMonth(from) };
  }
  if (choice.preset === 'custom') return { from: choice.from, to: choice.to };
  return { from: '', to: '' };
}

export const inRange = (day: string, { from, to }: Range) => (!from || day >= from) && (!to || day <= to);

/** 'YYYY-MM' jika periodenya tepat satu bulan penuh, selain itu null. */
export function fullMonth({ from, to }: Range): string | null {
  if (!from.endsWith('-01') || to !== lastDayOfMonth(from)) return null;
  return from.slice(0, 7);
}

export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

export const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

export function describeRange(range: Range): string {
  const month = fullMonth(range);
  if (month) return monthName(month);
  if (!range.from && !range.to) return 'Seluruh periode';
  if (range.from === range.to) return longDate(range.from);
  return `${range.from ? longDate(range.from) : 'Awal'} s.d. ${range.to ? longDate(range.to) : 'sekarang'}`;
}

export const bookingsInRange = (bookings: Booking[], range: Range) =>
  bookings.filter((booking) => inRange(toIsoDate(new Date(booking.createdAt)), range));

/** Pengeluaran lama tanpa tanggal ISO hanya ikut pada "Semua". */
export const expensesInRange = (expenses: OperationalExpense[], range: Range) =>
  expenses.filter((item) => (item.isoDate ? inRange(item.isoDate, range) : !range.from && !range.to));

/** Orang yang benar-benar masuk gerbang, sama dengan hitungan Dasbor. */
export const visitorsInRange = (bookings: Booking[], range: Range) =>
  bookings
    .flatMap((booking) => booking.entries ?? [])
    .filter((entry) => entry.checkedInAt && inRange(toIsoDate(new Date(entry.checkedInAt)), range))
    .reduce((sum, entry) => sum + entry.peopleCount, 0);
