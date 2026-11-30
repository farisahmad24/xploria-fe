import { demoDay, demoIso } from '@/data/demoClock';
import { initialOnlineRules } from '@/data/seedOnlineSales';
import { initialTicketItems } from '@/data/ticketItems';
import { buildBookingItems, buildTicketEntries } from '@/lib/bookings';
import type { Booking, PaymentMethod, SalesChannel } from '@/types/ticket';

const NAMES = [
  'Andi Pratama', 'Siti Rahayu', 'Dimas Kurniawan', 'Rina Wulandari', 'Budi Santoso', 'Maya Lestari',
  'Fajar Nugroho', 'Dewi Anggraini', 'Michael John', 'Citra Kusuma', 'Hendra Gunawan', 'Nabila Putri',
  'Yoga Saputra', 'Lina Marlina', 'Rendra Wijaya', 'Sarah Anderson',
];
const METHODS: PaymentMethod[] = ['cash', 'qris', 'ewallet', 'transfer'];

type Gate = 'none' | 'partial' | 'all';

type Spec = {
  visit: number; // hari relatif terhadap hari ini
  bought: number;
  hour: number;
  gate: Gate;
  channel: SalesChannel;
  quantities: Record<string, number>;
};

// Kondisi yang wajib terwakili.
const CASES: Spec[] = [
  { visit: 0, bought: 0, hour: 8, gate: 'all', channel: 'loket', quantities: { 'tkt-001': 2, 'tkt-002': 1 } },
  { visit: 0, bought: 0, hour: 9, gate: 'partial', channel: 'loket', quantities: { 'tkt-001': 3 } },
  { visit: 0, bought: 0, hour: 10, gate: 'none', channel: 'loket', quantities: { 'tkt-003': 1 } },
  { visit: 0, bought: -2, hour: 14, gate: 'none', channel: 'online', quantities: { 'tkt-004': 2 } },
  { visit: 0, bought: -1, hour: 19, gate: 'all', channel: 'online', quantities: { 'tkt-007': 1 } },
  { visit: 1, bought: 0, hour: 11, gate: 'none', channel: 'online', quantities: { 'tkt-001': 2, 'tkt-006': 2 } },
  { visit: 3, bought: -1, hour: 13, gate: 'none', channel: 'loket', quantities: { 'tkt-008': 2 } },
  { visit: 12, bought: 0, hour: 12, gate: 'none', channel: 'online', quantities: { 'tkt-003': 2 } },
  // Lewat masa berlaku dan tidak pernah dipakai.
  { visit: -6, bought: -8, hour: 15, gate: 'none', channel: 'online', quantities: { 'tkt-001': 2 } },
  // Tiket online kunjungan kemarin yang masih berlaku.
  { visit: -1, bought: -1, hour: 16, gate: 'none', channel: 'online', quantities: { 'tkt-005': 2 } },
];

// Riwayat setahun ke belakang untuk grafik dan laporan. Sengaja tidak setiap hari
// ada transaksi: akhir pekan ramai, hari kerja hanya sesekali, sisanya kosong.
const hasVisitors = (daysAgo: number) => {
  const weekday = demoDay(-daysAgo).getDay();
  return daysAgo <= 2 || weekday === 0 || weekday === 6 || daysAgo % 9 === 0;
};

const HISTORY: Spec[] = Array.from({ length: 364 }, (_, index) => index + 1)
  .filter(hasVisitors)
  .flatMap((daysAgo) =>
  Array.from({ length: 1 + ((daysAgo * 7) % 3) }, (_, n): Spec => {
    const pick = daysAgo * 3 + n;
    const types = ['tkt-001', 'tkt-002', 'tkt-003', 'tkt-001', 'tkt-006', 'tkt-004'];
    return {
      visit: -daysAgo,
      bought: -daysAgo,
      hour: 8 + ((pick * 5) % 9),
      gate: 'all',
      channel: pick % 4 === 0 ? 'online' : 'loket',
      quantities: { [types[pick % types.length]]: 1 + (pick % 4) },
    };
  })
);

function build(spec: Spec, index: number): Booking {
  const items = buildBookingItems(spec.quantities, initialTicketItems);
  const created = demoDay(spec.bought, spec.hour, (index * 7) % 60);
  // Transaksi hari ini tidak boleh bertanggal di masa depan.
  if (created > new Date()) created.setTime(Date.now() - (index + 1) * 60_000);

  const visitDate = demoIso(spec.visit);
  const datePart = demoIso(spec.bought).replace(/-/g, '');
  const sequence = String(index + 1).padStart(3, '0');
  // Nomor id tetap unik walau lebih dari 999 transaksi.
  const sameDay = spec.visit === spec.bought;
  const code = `${sameDay ? 'TK-TODAY' : 'TK-BOOK'}-${datePart}-${sequence}`;

  const checkedAt = demoDay(spec.visit, Math.min(spec.hour + 1, 17));
  if (checkedAt > new Date()) checkedAt.setTime(Date.now() - 60_000);
  const entries = buildTicketEntries(
    items,
    visitDate,
    spec.channel === 'online' ? initialOnlineRules.validityDays : 1,
    (unit) => `TK-${visitDate.replace(/-/g, '')}-D${sequence}${String(unit + 1).padStart(2, '0')}`
  ).map((entry, unit) => ({
    ...entry,
    checkedInAt: spec.gate === 'all' || (spec.gate === 'partial' && unit === 0) ? checkedAt.toISOString() : null,
  }));
  const allIn = entries.every((entry) => entry.checkedInAt);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = spec.channel === 'loket' && index % 9 === 0 ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal - discountAmount;

  return {
    id: `demo-${sequence}`,
    code,
    orderNo: code,
    invoiceNo: `INV-${datePart}-${sequence}`,
    barcode: `BC-${datePart}-${sequence}`,
    ticketCount: entries.length,
    visitorName: NAMES[index % NAMES.length],
    phone: `0812${String(34000000 + index * 137)}`,
    visitDate,
    channel: spec.channel,
    entries,
    items,
    subtotal,
    discountAmount,
    total,
    totalPrice: total,
    status: allIn ? 'validated' : 'booked',
    bookingType: sameDay ? 'hari_ini' : 'mendatang',
    // Pembelian aplikasi tidak memakai uang tunai.
    paymentMethod: METHODS[spec.channel === 'online' ? 1 + (index % 3) : index % 4],
    createdAt: created.toISOString(),
    validatedAt: allIn ? checkedAt.toISOString() : null,
    cashierName: spec.channel === 'online' ? 'Aplikasi Mobile' : 'Kasir Wisata 1',
  };
}

export const seedBookings: Booking[] = [...CASES, ...HISTORY]
  .map(build)
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
