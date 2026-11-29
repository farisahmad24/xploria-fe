/**
 * Penjualan online: aturan tiket (sekali atur untuk semua jenis tiket) dan aktivasi
 * rekening pencairan. Hanya memengaruhi pembelian lewat aplikasi.
 *
 * SEMENTARA disimpan di localStorage.
 *
 * BACKEND:
 * - Aturan: GET/PUT /api/web/v1/online-sales/rules
 *   { validity_days: 1..365, refundable: boolean }. Milik destinasi (manajer & admin).
 *   Nilainya disalin ke tiap pesanan online saat dibeli, jadi perubahan tidak
 *   mengenai tiket yang sudah terjual. Tidak ada lagi validity_days/refundable
 *   per jenis tiket. Tiket loket hanya berlaku pada tanggal kunjungan.
 * - Aktivasi: GET/POST /api/web/v1/online-sales/activation (HANYA manajer yang mengirim).
 *   Ganti rekening harus diverifikasi ulang. Nomor rekening dan bukti adalah data
 *   sensitif: simpan terenkripsi, jangan kirim utuh ke role selain manajer.
 * - Verifikasi: GET /api/web/v1/super-admin/online-activations dan
 *   POST .../{id}/approve | /reject { reason }.
 * - Aplikasi hanya boleh menjual jika status destinasi 'active'.
 */
import { initialOnlineActivation, initialOnlineRules } from '@/data/seedOnlineSales';
import { accountKey, isDemoAccount } from '@/lib/accountData';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { DEMO_ACCOUNT, readAccountId } from '@/lib/profile';

export type OnlineRules = { validityDays: number; refundable: boolean };

export type ActivationStatus = 'pending' | 'active' | 'rejected';

export type OnlineActivation = {
  accountId: string;
  destinationName: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  proofFileName: string;
  status: ActivationStatus;
  submittedAt: string;
  rejectionReason?: string;
};

const DEFAULT_RULES: OnlineRules = { validityDays: 1, refundable: false };

export function useOnlineRules() {
  return useStoredValue<OnlineRules>(
    accountKey('online-rules'),
    isDemoAccount() ? initialOnlineRules : DEFAULT_RULES
  );
}
export function saveOnlineRules(rules: OnlineRules) {
  return writeStored(accountKey('online-rules'), rules);
}

// Satu daftar untuk semua akun supaya Super Admin bisa memeriksanya.
const ACTIVATION_KEY = 'xploria:online-activations:v1';
type Activations = Record<string, OnlineActivation>;
const initialActivations: Activations = { [DEMO_ACCOUNT]: initialOnlineActivation };

export function useActivations() {
  return useStoredValue<Activations>(ACTIVATION_KEY, initialActivations);
}

/** Aktivasi milik akun yang sedang login, atau null jika belum pernah diajukan. */
export function useOwnActivation() {
  return useActivations()[readAccountId()] ?? null;
}

const write = (activation: OnlineActivation) =>
  writeStored(ACTIVATION_KEY, {
    ...readStored<Activations>(ACTIVATION_KEY, initialActivations),
    [activation.accountId]: activation,
  });

export function submitActivation(
  data: Pick<OnlineActivation, 'destinationName' | 'bankName' | 'accountNumber' | 'accountHolder' | 'proofFileName'>
) {
  return write({
    ...data,
    accountId: readAccountId(),
    status: 'pending',
    submittedAt: new Date().toISOString(),
  });
}

export function reviewActivation(activation: OnlineActivation, status: 'active' | 'rejected', reason?: string) {
  return write({ ...activation, status, rejectionReason: status === 'rejected' ? reason : undefined });
}

export const maskAccountNumber = (value: string) => `•••• ${value.slice(-4)}`;

export const ACTIVATION_LABEL: Record<ActivationStatus, string> = {
  pending: 'Menunggu verifikasi',
  active: 'Aktif',
  rejected: 'Ditolak',
};
