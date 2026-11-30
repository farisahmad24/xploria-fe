/**
 * Staf tempat wisata: undangan lewat email, role, dan hak akses per kelompok menu.
 *
 * SEMENTARA disimpan di localStorage. Email tidak benar-benar dikirim.
 *
 * BACKEND:
 * - Web dan mobile memakai sistem akun yang sama; pendaftaran hanya di mobile.
 * - Undang: POST /api/web/v1/staff/invitations { email, role, access[] } (HANYA manajer).
 *   Server mengirim email dan menetapkan masa berlaku.
 * - Terima / tolak: POST /api/web/v1/staff/invitations/{id}/accept | /decline,
 *   hanya oleh akun dengan email yang sama dan sudah diverifikasi.
 * - Ubah akses / nonaktifkan / hapus: PATCH | DELETE /api/web/v1/staff/{id}
 * - Hak akses WAJIB diperiksa server di tiap endpoint. Menyembunyikan menu di web
 *   bukan pengamanan.
 */
import { initialStaff, travelerAccounts } from '@/data/seedStaff';
import { rolesNavigation } from '@/data/rolesNavData';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import { findRoleByEmail } from '@/lib/profile';
import type { RoleNavConfig, UserRole } from '@/types/roles';
import type { AccessKey, StaffRecord, StaffRole, TravelerAccount } from '@/types/staff';

const KEY = 'xploria:staff:v1';
export const INVITE_DAYS = 7;

export const ROLE_LABEL: Record<StaffRole, string> = { admin: 'Admin', kasir: 'Kasir' };

export const ACCESS_GROUPS: { key: AccessKey; label: string; hint: string; menus: string[] }[] = [
  { key: 'info', label: 'Informasi wisata', hint: 'Foto, deskripsi, jam buka, fasilitas', menus: ['mo-destinasi'] },
  { key: 'ulasan', label: 'Ulasan', hint: 'Membaca dan membalas ulasan', menus: ['mo-ulasan'] },
  {
    key: 'tiket',
    label: 'Kategori, tiket, dan harga',
    hint: 'Mengubah jenis tiket, harga, dan aturan jual online',
    menus: ['mo-tiket-categories', 'mo-tiket-manage', 'mo-tiket-online'],
  },
  {
    key: 'loket',
    label: 'Penjualan loket',
    hint: 'Jual tiket, riwayat, kalender, tutup kasir',
    menus: ['mo-tiket-sales', 'mo-tiket-history', 'mo-tiket-calendar', 'mo-tiket-closeorder'],
  },
  { key: 'validasi', label: 'Validasi tiket', hint: 'Memindai tiket di gerbang', menus: ['mo-tiket-validate'] },
  { key: 'pengeluaran', label: 'Pengeluaran operasional', hint: 'Mencatat biaya harian', menus: ['mo-pengeluaran'] },
  {
    key: 'laporan',
    label: 'Laporan',
    hint: 'Laporan keuangan, pengunjung, dan penjualan',
    menus: ['mo-report-visitors-cat', 'mo-report-finance', 'mo-report-tickets', 'mo-report-print'],
  },
];

export const DEFAULT_ACCESS: Record<StaffRole, AccessKey[]> = {
  admin: ['info', 'ulasan', 'pengeluaran', 'laporan'],
  kasir: ['loket', 'validasi'],
};

// ─── Hak akses & menu ─────────────────────────────────────────────────────

/** Admin adalah pelihat laporan: selalu boleh membuka, tetapi tidak mencetak atau mengekspor. */
export const isReportViewer = (role: UserRole | StaffRole) => role === 'admin';

/** Hak akses yang benar-benar berlaku, termasuk yang melekat pada role. */
export const effectiveAccess = (role: UserRole | StaffRole, access: AccessKey[]): AccessKey[] =>
  isReportViewer(role) && !access.includes('laporan') ? [...access, 'laporan'] : access;

export function allowedMenus(access: AccessKey[], role: UserRole) {
  const menus = new Set([
    'mo-dash',
    ...ACCESS_GROUPS.filter((group) => access.includes(group.key)).flatMap((group) => group.menus),
  ]);
  if (isReportViewer(role)) menus.delete('mo-report-print');
  return menus;
}

/**
 * Menu pengelola. Staf memakai menu Manajer yang disaring sesuai hak akses.
 * Akun staf dan pembagian hasil tidak masuk kelompok mana pun, jadi selalu khusus Manajer.
 */
export function navigationFor(role: UserRole, access: AccessKey[]): RoleNavConfig {
  if (role === 'Manajer' || role === 'superadmin') return rolesNavigation[role];
  const allowed = allowedMenus(access, role);
  return {
    role,
    roleTitle: ROLE_LABEL[role].toUpperCase(),
    groups: rolesNavigation.Manajer.groups.flatMap((group) => {
      if (group.items.length === 0) return allowed.has(group.id) ? [group] : [];
      const items = group.items.filter((item) => allowed.has(item.id));
      return items.length ? [{ ...group, items }] : [];
    }),
  };
}

// ─── Akun wisatawan ───────────────────────────────────────────────────────

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const findTraveler = (email: string): TravelerAccount | undefined =>
  travelerAccounts.find((account) => account.email === normalizeEmail(email));

// ─── Penyimpanan ──────────────────────────────────────────────────────────

export const getStaff = () => readStored<StaffRecord[]>(KEY, initialStaff);
export const useStaff = () => useStoredValue<StaffRecord[]>(KEY, initialStaff);

export const inviteExpiresAt = (record: StaffRecord) =>
  new Date(new Date(record.invitedAt).getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000);

export const isExpired = (record: StaffRecord) =>
  record.status === 'pending' && inviteExpiresAt(record).getTime() < Date.now();

export const findStaffByEmail = (email: string) => getStaff().find((item) => item.email === normalizeEmail(email));

/** Pesan galat jika email tidak boleh diundang, atau null. */
export function inviteError(email: string, placeAccount: string): string | null {
  const target = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) return 'Format email tidak valid.';
  const demoRole = findRoleByEmail(target);
  if (demoRole === 'Manajer' || demoRole === 'superadmin' || findRegistrationByEmail(target)) {
    return 'Email ini milik pengelola, tidak bisa dijadikan staf.';
  }
  const existing = findStaffByEmail(target);
  // Undangan yang ditolak atau kedaluwarsa boleh diganti.
  if (!existing || existing.status === 'rejected' || isExpired(existing)) return null;
  return existing.placeAccount === placeAccount
    ? 'Email ini sudah ada di daftar staf.'
    : 'Email ini sudah menjadi staf di tempat wisata lain.';
}

export function inviteStaff(data: Pick<StaffRecord, 'placeAccount' | 'email' | 'role' | 'access'>): StaffRecord | null {
  const email = normalizeEmail(data.email);
  const record: StaffRecord = {
    ...data,
    email,
    id: `STF-${String(Date.now()).slice(-6)}`,
    status: 'pending',
    invitedAt: new Date().toISOString(),
  };
  return writeStored(KEY, [...getStaff().filter((item) => item.email !== email), record]) ? record : null;
}

export const updateStaff = (id: string, patch: Partial<StaffRecord>) =>
  writeStored(
    KEY,
    getStaff().map((item) => (item.id === id ? { ...item, ...patch } : item))
  );

export const removeStaff = (id: string) =>
  writeStored(
    KEY,
    getStaff().filter((item) => item.id !== id)
  );
