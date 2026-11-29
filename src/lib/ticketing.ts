/**
 * Lapisan data tiket. Semua halaman membaca & menulis data tiket lewat berkas ini.
 *
 * SEMENTARA disimpan di localStorage. Saat API siap, cukup ganti isi berkas ini.
 *
 * BACKEND (aturan umum):
 * - Semua data tiket milik satu destinasi; akun pengelola/kasir terikat ke satu
 *   destinasi. Server wajib menolak akses ke destinasi lain.
 * - Satu sumber data dipakai loket (web) dan online (aplikasi), dibedakan `channel`.
 * - Harga, diskon, dan ketersediaan dihitung ulang di server.
 */
import { seedBookings } from '@/data/seedBookings';
import { ticketCategories as seedCategories } from '@/data/ticketCategories';
import { initialTicketItems } from '@/data/ticketItems';
import { accountKey, isDemoAccount } from '@/lib/accountData';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import type { Booking, TicketCategory, TicketItem } from '@/types/ticket';

// Akun demo berisi data contoh (semua kondisi); akun mitra baru mulai kosong.
const NONE: never[] = [];
const categoryFallback = () => (isDemoAccount() ? seedCategories : NONE);
const ticketFallback = () => (isDemoAccount() ? initialTicketItems : NONE);
const bookingFallback = () => (isDemoAccount() ? seedBookings : NONE);

// BACKEND: GET/POST/PATCH/DELETE /api/web/v1/ticket-categories
// - Kategori milik destinasi; nama unik per destinasi; tanpa kategori bawaan.
// - Tolak hapus (409) jika masih dipakai jenis tiket.
export function useCategories() {
  return useStoredValue<TicketCategory[]>(accountKey('ticket-categories'), categoryFallback());
}
export function saveCategories(categories: TicketCategory[]) {
  return writeStored(accountKey('ticket-categories'), categories);
}

// BACKEND: GET/POST/PATCH/DELETE /api/web/v1/ticket-types
// - Field: category_id, name, price, discount_percent,
//   people_per_ticket (default 1), facilities, excluded_facilities, terms,
//   how_to_redeem, refund_info, sell_counter, sell_online (keduanya false = tidak dijual).
// - Kategori wajib dan harus milik destinasi yang sama.
// - validity_days & refundable tidak lagi per jenis tiket (lihat lib/onlineSales.ts).
export function useTicketTypes() {
  return useStoredValue<TicketItem[]>(accountKey('ticket-types'), ticketFallback());
}
export function saveTicketTypes(tickets: TicketItem[]) {
  return writeStored(accountKey('ticket-types'), tickets);
}

// BACKEND: GET /api/web/v1/ticket-sales/history
//          POST /api/web/v1/ticket-sales
// - Kirim: visit_date, visitor_name, visitor_phone, payment_method,
//   discount_type, discount_value, items[{ ticket_type_id, quantity }].
// - Tidak ada durasi multi-hari.
// - Terima: entries[] (satu kode per tiket, berisi people_count & valid_until).
// - Hanya jenis tiket sell_counter. Kasir wajib punya sesi aktif.
// - Belum diputuskan: cara konfirmasi pembayaran non-tunai di loket. Tiket yang
//   belum lunas harus ditolak di gerbang.
export function useBookings() {
  return useStoredValue<Booking[]>(accountKey('bookings'), bookingFallback());
}
export function readBookings() {
  return readStored<Booking[]>(accountKey('bookings'), bookingFallback());
}
export function saveBookings(bookings: Booking[]) {
  return writeStored(accountKey('bookings'), bookings);
}
