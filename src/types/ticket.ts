// Kategori bebas dibuat pengelola dan milik satu destinasi. Hanya untuk pengelompokan.
export type TicketCategory = {
  id: string;
  name: string;
  description: string;
};

export type TicketItem = {
  id: string;
  categoryId: string;
  name: string;
  price: number;
  discount: number; // Diskon (%)
  peoplePerTicket: number; // 1 tiket = 1 QR untuk sejumlah orang ini
  facilities: string;
  includedFacilities?: string[];
  excludedFacilities?: string[];
  terms: string;
  howToRedeem?: string;
  refundInfo?: string; // Teks info saja; bisa/tidaknya batal diatur per destinasi
  sellCounter: boolean;
  sellOnline: boolean;
  createdAt: string;
};

export type BookingItem = {
  ticketTypeId: string;
  name: string;
  unitPrice: number; // Harga setelah diskon tiket
  quantity: number;
  peoplePerTicket?: number;
};

// Satu tiket terjual = satu QR.
export type TicketEntry = {
  code: string;
  ticketTypeId: string;
  ticketName: string;
  peopleCount: number;
  validFrom: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD, berlaku sampai akhir hari
  checkedInAt: string | null;
};

export type SalesChannel = 'loket' | 'online';

export type BookingStatus = 'booked' | 'validated';

export type BookingType = 'hari_ini' | 'mendatang';

export type PaymentMethod = 'cash' | 'qris' | 'ewallet' | 'transfer';

export type Booking = {
  id: string;
  // 11. No Invoice
  invoiceNo?: string;
  // 12. No Pesanan
  orderNo?: string;
  code: string; // Kode tiket / No Pesanan
  visitorName: string;
  phone: string;
  // 16. Tanggal Kunjungan
  visitDate: string;
  channel?: SalesChannel;
  entries?: TicketEntry[];
  items: BookingItem[];
  subtotal?: number;
  discountAmount?: number;
  // 13. Total Harga
  total: number;
  totalPrice?: number;
  // 14. Barcode
  barcode?: string;
  // 15. Jumlah Tiket
  ticketCount?: number;
  status: BookingStatus;
  bookingType: BookingType;
  paymentMethod: PaymentMethod;
  createdAt: string;
  validatedAt: string | null;
  cashierName?: string;
};

export type BookingDraft = {
  visitorName: string;
  phone: string;
  visitDate: string;
  quantities: Record<string, number>;
  bookingType: BookingType;
  paymentMethod: PaymentMethod;
  discountType?: 'percent' | 'nominal';
  discountValue?: number;
  discountAmount?: number;
};

export type DraftErrors = Partial<
  Record<'visitorName' | 'phone' | 'visitDate' | 'quantities' | 'bookingType' | 'paymentMethod', string>
>;

export type ValidationResult =
  | { kind: 'valid'; booking: Booking; entry: TicketEntry }
  | { kind: 'already_validated'; booking: Booking; entry: TicketEntry }
  | { kind: 'not_found' };

export type CloseOrderRecap = {
  id: string;
  closedAt: string;
  sessionOpenedAt: string;
  cashierName: string;
  totalRevenue: number;
  totalTransactions: number;
  totalTicketsSold: number;
  breakdownBookingType: {
    hariIniCount: number;
    hariIniRevenue: number;
    bookingCount: number;
    bookingRevenue: number;
  };
  breakdownTicketItems: {
    name: string;
    quantity: number;
    revenue: number;
  }[];
  breakdownPayment: {
    cash: number;
    qris: number;
    ewallet: number;
    transfer: number;
  };
};
