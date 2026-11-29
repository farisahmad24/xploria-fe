/**
 * Refund manual: hanya permintaan yang gagal dikembalikan otomatis.
 *
 * SEMENTARA disimpan di localStorage dengan data contoh.
 *
 * BACKEND:
 * - Daftar: GET /api/web/v1/super-admin/refunds?status=
 * - Selesai: POST /api/web/v1/super-admin/refunds/{id}/complete { note }
 * - Server yang memutuskan boleh tidaknya batal dan mencoba refund otomatis lebih dulu.
 */
import { initialRefunds } from '@/data/seedRefunds';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';

export type ManualRefund = {
  id: string;
  bookingCode: string;
  destinationName: string;
  buyerName: string;
  amount: number;
  paymentMethod: string;
  failedReason: string;
  requestedAt: string;
  status: 'pending' | 'done';
  transferNote?: string;
  resolvedAt?: string;
  resolvedBy?: string;
};

const KEY = 'xploria:refunds:v1';

export const useRefunds = () => useStoredValue<ManualRefund[]>(KEY, initialRefunds);

export function completeRefund(id: string, note: string, adminName: string): boolean {
  const list = readStored<ManualRefund[]>(KEY, initialRefunds);
  return writeStored(
    KEY,
    list.map((item) =>
      item.id === id
        ? { ...item, status: 'done' as const, transferNote: note, resolvedBy: adminName, resolvedAt: new Date().toISOString() }
        : item
    )
  );
}
