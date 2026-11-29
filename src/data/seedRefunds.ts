import type { ManualRefund } from '@/lib/refunds';

/** Data contoh: refund otomatis yang gagal. Di sistem asli dikirim oleh server. */
export const initialRefunds: ManualRefund[] = [
  {
    id: 'RFD-1001',
    bookingCode: 'XPL-ON-4821',
    destinationName: 'Pantai Ploria Indah',
    buyerName: 'Pembeli Contoh A',
    amount: 45000,
    paymentMethod: 'Transfer Virtual Account',
    failedReason: 'Metode pembayaran tidak mendukung pengembalian otomatis',
    requestedAt: '2026-11-27T09:15:00+07:00',
    status: 'pending',
  },
  {
    id: 'RFD-1002',
    bookingCode: 'XPL-ON-4807',
    destinationName: 'Pantai Ploria Indah',
    buyerName: 'Pembeli Contoh B',
    amount: 30000,
    paymentMethod: 'Dompet digital',
    failedReason: 'Penyedia pembayaran tidak merespons setelah 3 kali percobaan',
    requestedAt: '2026-11-28T16:40:00+07:00',
    status: 'pending',
  },
];
