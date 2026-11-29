import type {
  Booking,
  BookingDraft,
  BookingItem,
  CloseOrderRecap,
  DraftErrors,
  TicketCategory,
  TicketEntry,
  TicketItem,
  ValidationResult,
} from '@/types/ticket';
import type { ActivityItem } from '@/data/dashboardData';

export const MAX_QUANTITY_PER_CATEGORY = 20;

const numberFormatter = new Intl.NumberFormat('id-ID');
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatRupiah(value: number) {
  return `Rp\u00A0${numberFormatter.format(value)}`;
}

export function formatVisitDate(isoDate: string) {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00`));
}

export function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function countTickets(bookings: Booking[]) {
  return bookings.reduce(
    (sum, booking) => sum + booking.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0
  );
}

export function countValidatedTickets(bookings: Booking[]) {
  return countTickets(bookings.filter((booking) => booking.status === 'validated'));
}

export function sumRevenue(bookings: Booking[]) {
  return bookings.reduce((sum, booking) => sum + booking.total, 0);
}

export function countTicketsByDate(bookings: Booking[], date: Date) {
  const isoDate = toIsoDate(date);
  const filtered = bookings.filter((booking) => booking.visitDate === isoDate);
  return countTickets(filtered);
}

export function countValidatedTicketsByDate(bookings: Booking[], date: Date) {
  const isoDate = toIsoDate(date);
  const filtered = bookings.filter(
    (booking) => booking.visitDate === isoDate && booking.status === 'validated'
  );
  return countTickets(filtered);
}

export function sumRevenueByDate(bookings: Booking[], date: Date) {
  const isoDate = toIsoDate(date);
  const filtered = bookings.filter((booking) => booking.visitDate === isoDate);
  return sumRevenue(filtered);
}

export function validateDraft(draft: BookingDraft, todayIso: string): DraftErrors {
  const errors: DraftErrors = {};
  const name = draft.visitorName.trim();
  const phone = draft.phone.replace(/[\s-]/g, '');

  if (name.length < 3) {
    errors.visitorName = 'Nama minimal 3 karakter';
  }
  if (!/^\+?[0-9]{9,15}$/.test(phone)) {
    errors.phone = 'Nomor telepon tidak valid (9-15 angka)';
  }
  if (!draft.visitDate) {
    errors.visitDate = 'Pilih tanggal kunjungan';
  } else if (draft.bookingType === 'mendatang' && draft.visitDate <= todayIso) {
    errors.visitDate = 'Pemesanan mendatang wajib memilih tanggal kunjungan di masa mendatang';
  } else if (draft.visitDate < todayIso) {
    errors.visitDate = 'Tanggal kunjungan tidak boleh di masa lalu';
  }

  const totalQuantity = Object.values(draft.quantities).reduce((sum, qty) => sum + qty, 0);
  if (totalQuantity === 0) {
    errors.quantities = 'Pilih minimal 1 tiket';
  }

  return errors;
}

// BACKEND: perhitungan harga di bawah harus diulang di server.
export function ticketPrice(ticket: TicketItem) {
  return Math.max(0, Math.round(ticket.price * (1 - (ticket.discount || 0) / 100)));
}

/** Jenis tiket yang boleh dijual di loket. */
export function counterTickets(tickets: TicketItem[], categories: TicketCategory[]) {
  const categoryIds = new Set(categories.map((category) => category.id));
  return tickets.filter(
    (ticket) => ticket.sellCounter && categoryIds.has(ticket.categoryId)
  );
}

export function buildBookingItems(
  quantities: Record<string, number>,
  tickets: TicketItem[]
): BookingItem[] {
  return tickets
    .filter((ticket) => (quantities[ticket.id] ?? 0) > 0)
    .map((ticket) => ({
      ticketTypeId: ticket.id,
      name: ticket.name,
      unitPrice: ticketPrice(ticket),
      quantity: quantities[ticket.id],
      peoplePerTicket: ticket.peoplePerTicket,
    }));
}

export function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// BACKEND: kode tiket dibuat server; kode di sini hanya sementara.
function randomTicketCode(isoDate: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const token = Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
  return `TK-${isoDate.replace(/-/g, '')}-${token}`;
}

/**
 * Satu entri (satu QR) untuk setiap tiket yang dibeli.
 * validityDays: 1 untuk loket; untuk online mengikuti Aturan Tiket Online destinasi.
 */
export function buildTicketEntries(
  items: BookingItem[],
  visitDate: string,
  validityDays = 1,
  makeCode: (index: number) => string = () => randomTicketCode(visitDate)
): TicketEntry[] {
  const units = items.flatMap((item) => Array.from({ length: item.quantity }, () => item));
  return units.map((item, index) => ({
    code: makeCode(index),
    ticketTypeId: item.ticketTypeId,
    ticketName: item.name,
    peopleCount: item.peoplePerTicket ?? 1,
    validFrom: visitDate,
    validUntil: addDays(visitDate, validityDays - 1),
    checkedInAt: null,
  }));
}

export function createBooking(
  draft: BookingDraft,
  tickets: TicketItem[],
  existing: Booking[],
  now: Date,
  cashierName?: string
): Booking {
  const items = buildBookingItems(draft.quantities, tickets);
  const sequence = String(existing.length + 1).padStart(3, '0');
  const datePart = toIsoDate(now).replace(/-/g, '');
  const prefix = draft.bookingType === 'hari_ini' ? 'TK-TODAY' : 'TK-BOOK';
  const code = `${prefix}-${datePart}-${sequence}`;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = Math.min(draft.discountAmount || 0, subtotal);
  const total = Math.max(0, subtotal - discountAmount);
  const entries = buildTicketEntries(items, draft.visitDate);

  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    code,
    orderNo: code,
    invoiceNo: `INV-${datePart}-${sequence}`,
    barcode: `BC-${datePart}-${sequence}`,
    ticketCount: entries.length,
    totalPrice: total,
    visitorName: draft.visitorName.trim(),
    phone: draft.phone.replace(/[\s-]/g, ''),
    visitDate: draft.visitDate,
    channel: 'loket',
    entries,
    items,
    subtotal,
    discountAmount,
    total,
    // Sudah lunas tetapi belum masuk; berubah setelah semua QR dipindai.
    status: 'booked',
    bookingType: draft.bookingType,
    paymentMethod: draft.paymentMethod,
    createdAt: now.toISOString(),
    validatedAt: null,
    cashierName: cashierName || 'Kasir Wisata 1 (Kasir)',
  };
}

export function formatRelativeTime(iso: string, now: Date) {
  const minutes = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit yang lalu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam yang lalu`;
  return `${Math.round(hours / 24)} hari yang lalu`;
}

export function buildActivityItems(bookings: Booking[], now: Date): ActivityItem[] {
  const events = bookings.flatMap((booking) => {
    const isWalkIn = booking.bookingType === 'hari_ini';
    const created = {
      id: `${booking.id}-created`,
      title: `${isWalkIn ? 'Pemesanan Hari ini' : 'mendatang Tiket'} ${booking.code} oleh ${booking.visitorName}`,
      at: booking.createdAt,
      tone: isWalkIn ? ('emerald' as const) : ('blue' as const),
    };
    if (!booking.validatedAt) return [created];
    return [
      created,
      {
        id: `${booking.id}-validated`,
        title: `Tiket ${booking.code} divalidasi di gerbang`,
        at: booking.validatedAt,
        tone: 'emerald' as const,
      },
    ];
  });

  return events
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .map(({ id, title, at, tone }) => ({ id, title, time: formatRelativeTime(at, now), tone }));
}

// BACKEND: POST /api/web/v1/ticket-validations/check-in  { ticket_code }
// Wajib di server: tolak jika belum lunas, dibatalkan, sudah dipakai, belum
// berlaku, atau lewat valid_until (WIB). Kunci baris saat check-in. Kirim balik
// people_count supaya petugas bisa menghitung rombongan.
// TODO(frontend tahap 4): cek masa berlaku dan status batal di sini.
export function validateTicketCode(
  bookings: Booking[],
  rawCode: string,
  now: Date
): { result: ValidationResult; bookings: Booking[] } {
  const code = rawCode.trim().toUpperCase();
  const booking = bookings.find((item) => item.entries?.some((entry) => entry.code === code));
  const entry = booking?.entries?.find((item) => item.code === code);

  if (!booking?.entries || !entry) {
    return { result: { kind: 'not_found' }, bookings };
  }
  if (entry.checkedInAt) {
    return { result: { kind: 'already_validated', booking, entry }, bookings };
  }

  const checkedIn = { ...entry, checkedInAt: now.toISOString() };
  const entries = booking.entries.map((item) => (item.code === code ? checkedIn : item));
  const allIn = entries.every((item) => item.checkedInAt);
  const updated: Booking = {
    ...booking,
    entries,
    status: allIn ? 'validated' : 'booked',
    validatedAt: allIn ? now.toISOString() : null,
  };
  return {
    result: { kind: 'valid', booking: updated, entry: checkedIn },
    bookings: bookings.map((item) => (item.id === booking.id ? updated : item)),
  };
}

// ── Automatic Sales Recap Generator ──────────────────────────────────────────
export function generateCloseOrderRecap(
  bookings: Booking[],
  cashierName: string,
  sessionOpenedAt: string,
  now: Date = new Date()
): CloseOrderRecap {
  const dateStr = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const recapId = `RCP-${toIsoDate(now).replace(/-/g, '')}-${String(Math.floor(Math.random() * 90) + 10)}`;

  const totalRevenue = bookings.reduce((sum, b) => sum + b.total, 0);
  const totalTransactions = bookings.length;
  const totalTicketsSold = bookings.reduce(
    (sum, b) => sum + b.items.reduce((s, it) => s + it.quantity, 0),
    0
  );

  const hariIniBookings = bookings.filter((b) => b.bookingType === 'hari_ini');
  const bookingBookings = bookings.filter((b) => b.bookingType === 'mendatang');

  // Breakdown per jenis tiket
  const ticketMap = new Map<string, { quantity: number; revenue: number }>();
  for (const b of bookings) {
    const gross = b.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    for (const item of b.items) {
      const existing = ticketMap.get(item.name) || { quantity: 0, revenue: 0 };
      ticketMap.set(item.name, {
        quantity: existing.quantity + item.quantity,
        revenue: existing.revenue + Math.round((item.unitPrice * item.quantity * b.total) / (gross || 1)),
      });
    }
  }

  const breakdownTicketItems = Array.from(ticketMap.entries()).map(([name, data]) => ({
    name,
    quantity: data.quantity,
    revenue: data.revenue,
  }));

  // Breakdown metode pembayaran
  const paymentBreakdown = {
    cash: 0,
    qris: 0,
    ewallet: 0,
    transfer: 0,
  };

  for (const b of bookings) {
    const method = b.paymentMethod || 'cash';
    if (method in paymentBreakdown) {
      paymentBreakdown[method] += b.total;
    } else {
      paymentBreakdown.cash += b.total;
    }
  }

  return {
    id: recapId,
    closedAt: `${dateStr}, ${timeStr} WIB`,
    sessionOpenedAt,
    cashierName,
    totalRevenue,
    totalTransactions,
    totalTicketsSold,
    breakdownBookingType: {
      hariIniCount: hariIniBookings.length,
      hariIniRevenue: hariIniBookings.reduce((sum, b) => sum + b.total, 0),
      bookingCount: bookingBookings.length,
      bookingRevenue: bookingBookings.reduce((sum, b) => sum + b.total, 0),
    },
    breakdownTicketItems,
    breakdownPayment: paymentBreakdown,
  };
}
