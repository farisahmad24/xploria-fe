import { useMemo } from 'react';
import { roleProfiles } from '@/data/rolesNavData';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import type { UserRole } from '@/types/roles';
import type { SessionProfile, StoredProfile } from '@/types/profile';

/** Sama dengan password default pada halaman login. */
export const DEFAULT_PASSWORD = 'password123';
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const PROFILE_KEY_PREFIX = 'ePloria_profile_';
const NO_ROLE_KEY = 'ePloria_profile_none';

const DEFAULT_ACCOUNT: Record<UserRole, { username: string; email: string }> = {
  Manajer: { username: 'wisata1', email: 'wisata1@xploria.com' },
  admin: { username: 'admin.wisata1', email: 'admin.wisata1@xploria.com' },
  kasir: { username: 'kasir.wisata1', email: 'kasir.wisata1@xploria.com' },
  superadmin: { username: 'superadmin', email: 'superadmin@xploria.com' },
};

const demoProfileKey = (role: UserRole) => `${PROFILE_KEY_PREFIX}${role}`;
const mitraProfileKey = (email: string) => `${PROFILE_KEY_PREFIX}mitra_${email}`;

// ─── Sesi mitra ───────────────────────────────────────────────────────────
// Mitra yang disetujui memakai role Manajer, tetapi identitas dan profilnya terpisah dari akun contoh.

const MITRA_SESSION_KEY = 'ePloria_mitra_session';

export type MitraSession = {
  email: string;
  fullName: string;
  phone: string;
  destinationName: string;
  passwordHash: string;
};

export const startMitraSession = (session: MitraSession) => writeStored(MITRA_SESSION_KEY, session);
export const endMitraSession = () => writeStored(MITRA_SESSION_KEY, null);

const readMitraSession = (role: UserRole) =>
  role === 'Manajer' ? readStored<MitraSession | null>(MITRA_SESSION_KEY, null) : null;

export const DEMO_ACCOUNT = 'demo';

// ─── Sesi staf ────────────────────────────────────────────────────────────
// Staf memakai akunnya sendiri, tetapi datanya milik tempat wisata yang mengundang.

const STAFF_SESSION_KEY = 'xploria:staff-session';

export type StaffSession = {
  email: string;
  fullName: string;
  phone: string;
  placeAccount: string;
  destinationName?: string;
  /** Akun contoh admin / kasir: profilnya tetap memakai kunci per role. */
  isDemoLogin: boolean;
};

export const startStaffSession = (session: StaffSession) => writeStored(STAFF_SESSION_KEY, session);
export const endStaffSession = () => writeStored(STAFF_SESSION_KEY, null);
export const readStaffSessionInfo = () => readStored<StaffSession | null>(STAFF_SESSION_KEY, null);

const isStaffRole = (role: UserRole) => role === 'admin' || role === 'kasir';
/** Identitas pribadi staf non-contoh, atau null. */
const personalStaff = (role: UserRole, session: StaffSession | null) =>
  isStaffRole(role) && session && !session.isDemoLogin ? session : null;

const staffProfileKey = (email: string) => `${PROFILE_KEY_PREFIX}staff_${email}`;

/** Hash password akun staf / wisatawan yang sudah diganti lewat "Profil Saya", atau null. */
export const getChangedStaffPasswordHash = (email: string) =>
  readStored<StoredProfile | null>(staffProfileKey(email), null)?.passwordHash ?? null;

/** Mitra yang sedang login, atau null untuk akun demo. */
export const readMitraAccountInfo = () => readStored<MitraSession | null>(MITRA_SESSION_KEY, null);

/** Pemisah data per tempat: 'demo' untuk akun contoh, email manajer untuk mitra dan stafnya. */
export const readAccountId = () =>
  readStaffSessionInfo()?.placeAccount ?? readMitraAccountInfo()?.email ?? DEMO_ACCOUNT;

/** Hash password mitra yang sudah diganti lewat "Profil Saya", atau null. */
export const getChangedMitraPasswordHash = (email: string) =>
  readStored<StoredProfile | null>(mitraProfileKey(email), null)?.passwordHash ?? null;

/** Username harus lolos validateProfileForm. */
const toUsername = (email: string) => {
  const name = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '');
  return (name.length >= 4 ? name : `mitra.${name}`).slice(0, 20);
};

const profileKey = (role: UserRole) => {
  const staff = personalStaff(role, readStaffSessionInfo());
  if (staff) return staffProfileKey(staff.email);
  const mitra = readMitraSession(role);
  return mitra ? mitraProfileKey(mitra.email) : demoProfileKey(role);
};

// ─── Penyimpanan ──────────────────────────────────────────────────────────

export function getStoredProfile(role: UserRole): StoredProfile | null {
  return readStored<StoredProfile | null>(profileKey(role), null);
}

/** Menggabungkan patch ke profil tersimpan. Mengembalikan false jika penyimpanan gagal. */
export function saveStoredProfile(role: UserRole, patch: Partial<StoredProfile>): boolean {
  const current = getStoredProfile(role);
  const defaults = buildSessionProfile(role, null, readMitraSession(role), readStaffSessionInfo());
  const next: StoredProfile = {
    fullName: defaults.userName,
    username: defaults.username,
    email: defaults.email,
    phone: defaults.phone,
    avatarDataUrl: null,
    passwordHash: null,
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  return writeStored(profileKey(role), next);
}

/** Gabungan data default role dengan override tersimpan. */
export function buildSessionProfile(
  role: UserRole,
  stored: StoredProfile | null,
  mitra: MitraSession | null = null,
  staff: StaffSession | null = null
): SessionProfile {
  const base = roleProfiles[role];
  const person = mitra ?? personalStaff(role, staff);
  const account = person
    ? { username: toUsername(person.email), email: person.email }
    : DEFAULT_ACCOUNT[role];
  const userName = stored?.fullName || person?.fullName || base.userName;
  return {
    role,
    userName,
    username: stored?.username || account.username,
    email: stored?.email || account.email,
    phone: stored?.phone ?? person?.phone ?? '',
    avatarDataUrl: stored?.avatarDataUrl ?? null,
    avatarText: userName === base.userName ? base.avatarText : getInitials(userName),
    title: base.title,
    userRoleName: base.userRoleName,
    destinationName: person?.destinationName,
  };
}

/** Role akun yang memakai email ini (mengikuti perubahan di "Profil Saya"), atau null. */
export function findRoleByEmail(email: string): UserRole | null {
  const target = email.trim().toLowerCase();
  const roles = Object.keys(DEFAULT_ACCOUNT) as UserRole[];
  // Hanya akun contoh; sesi mitra tidak boleh ikut memengaruhi.
  return (
    roles.find((role) => {
      const stored = readStored<StoredProfile | null>(demoProfileKey(role), null);
      return buildSessionProfile(role, stored).email.toLowerCase() === target;
    }) ?? null
  );
}

export function useSessionProfile(role: UserRole): SessionProfile;
export function useSessionProfile(role: UserRole | null): SessionProfile | null;
export function useSessionProfile(role: UserRole | null): SessionProfile | null {
  const session = useStoredValue<MitraSession | null>(MITRA_SESSION_KEY, null);
  const mitra = role === 'Manajer' ? session : null;
  const staff = useStoredValue<StaffSession | null>(STAFF_SESSION_KEY, null);
  const stored = useStoredValue<StoredProfile | null>(role ? profileKey(role) : NO_ROLE_KEY, null);
  return useMemo(
    () => (role ? buildSessionProfile(role, stored, mitra, staff) : null),
    [role, stored, mitra, staff]
  );
}

// ─── Password ─────────────────────────────────────────────────────────────

export async function hashPassword(text: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Browser ini tidak mendukung enkripsi password (gunakan localhost atau HTTPS).');
  }
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(role: UserRole, input: string): Promise<boolean> {
  const stored = getStoredProfile(role);
  const expected =
    stored?.passwordHash ?? readMitraSession(role)?.passwordHash ?? (await hashPassword(DEFAULT_PASSWORD));
  return (await hashPassword(input)) === expected;
}

// ─── Util ─────────────────────────────────────────────────────────────────

export function getInitials(name: string): string {
  const words = name.replace(/[,.]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0][0] ?? '';
  const second = words.length > 1 ? words[1][0] : words[0][1] ?? '';
  return `${first}${second}`.toUpperCase();
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// ─── Validasi form profil ─────────────────────────────────────────────────

export type ProfileFormValues = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
};

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

export function validateProfileForm(values: ProfileFormValues): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const fullName = values.fullName.trim();
  const username = values.username.trim();
  const email = values.email.trim();
  const phone = values.phone.replace(/[\s-]/g, '');

  if (fullName.length < 3) errors.fullName = 'Nama lengkap minimal 3 karakter';
  if (!/^[a-z0-9._]{4,20}$/.test(username)) {
    errors.username = 'Username 4-20 karakter: huruf kecil, angka, titik, atau underscore';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid';
  if (phone && !/^\+?[0-9]{9,15}$/.test(phone)) {
    errors.phone = 'Nomor telepon tidak valid (9-15 angka)';
  }
  return errors;
}

export type PasswordFormValues = {
  current: string;
  next: string;
  confirm: string;
};

export type PasswordFormErrors = Partial<Record<keyof PasswordFormValues, string>>;

/** Validasi sinkron. Pengecekan password lama dilakukan terpisah (async) lewat verifyPassword. */
export function validatePasswordForm(values: PasswordFormValues): PasswordFormErrors {
  const errors: PasswordFormErrors = {};
  if (!values.current) errors.current = 'Masukkan password lama';
  if (values.next.length < MIN_PASSWORD_LENGTH) {
    errors.next = `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter`;
  } else if (values.next === values.current) {
    errors.next = 'Password baru harus berbeda dengan password lama';
  }
  if (values.confirm !== values.next) errors.confirm = 'Konfirmasi password tidak cocok';
  return errors;
}
