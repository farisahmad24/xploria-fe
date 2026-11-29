/**
 * Pengembalian dana: otomatis lewat penyedia pembayaran, manual hanya jika gagal.
 *
 * SEMENTARA disimpan di localStorage dengan data contoh. Tidak ada uang yang berpindah.
 *
 * BACKEND:
 * - Server yang memutuskan boleh tidaknya batal, lalu memanggil API refund penyedia
 *   pembayaran (kunci rahasia tidak boleh ada di web / aplikasi). Status akhir
 *   diterima lewat webhook.
 * - Daftar: GET /api/web/v1/super-admin/refunds?status=
 * - Coba lagi: POST /api/web/v1/super-admin/refunds/{id}/retry
 * - Selesai manual: POST /api/web/v1/super-admin/refunds/{id}/complete { note }
 */
import { initialRefunds } from '@/data/seedRefunds';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';

export type Refund = {
  id: string;
  bookingCode: string;
  destinationName: string;
  buyerName: string;
  amount: number;
  paymentMethod: string;
  requestedAt: string;
  method: 'otomatis' | 'manual';
  status: 'processing' | 'success' | 'failed';
  failedReason?: string;
  /** Apakah kegagalannya sementara sehingga layak dicoba lagi. */
  retryable?: boolean;
  transferNote?: string;
  resolvedAt?: string;
  resolvedBy?: string;
};

const KEY = 'xploria:refunds:v2';

export const useRefunds = () => useStoredValue<Refund[]>(KEY, initialRefunds);
const getRefunds = () => readStored<Refund[]>(KEY, initialRefunds);

const update = (id: string, patch: Partial<Refund>) =>
  writeStored(
    KEY,
    getRefunds().map((item) => (item.id === id ? { ...item, ...patch } : item))
  );

/** Simulasi percobaan ulang: kegagalan sementara berhasil, selain itu tetap gagal. */
export function retryRefund(id: string): 'success' | 'failed' | 'error' {
  const item = getRefunds().find((refund) => refund.id === id);
  if (!item) return 'error';
  if (!item.retryable) return 'failed';
  const saved = update(id, {
    status: 'success',
    failedReason: undefined,
    resolvedAt: new Date().toISOString(),
  });
  return saved ? 'success' : 'error';
}

export function completeRefundManually(id: string, note: string, adminName: string): boolean {
  return update(id, {
    method: 'manual',
    status: 'success',
    transferNote: note,
    resolvedBy: adminName,
    resolvedAt: new Date().toISOString(),
  });
}
