import { useMemo } from 'react';
import { initialAuditLogs, seedRegistrations, seedReviews } from '@/data/seedSuperAdmin';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { MIN_PASSWORD_LENGTH, findRoleByEmail, hashPassword } from '@/lib/profile';
import type { AuditLogEntry, MitraAccount, MitraCategory, MitraStatus } from '@/types/superAdmin';
import type {
  DocumentKey,
  FileMeta,
  MitraRegistration,
  OperatorType,
  RegistrationFiles,
  RegistrationValues,
} from '@/types/mitraRegistration';

const STORAGE_KEY = 'ePloria_mitra_registrations';

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_PHOTOS = 3;
export const DOCUMENT_FILE_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export const PHOTO_FILE_TYPES = ['image/jpeg', 'image/png'];

export const MITRA_CATEGORIES: MitraCategory[] = [
  'Pantai & Bahari',
  'Pegunungan & Alam',
  'Taman Rekreasi & Hiburan',
  'Budaya & Sejarah',
  'Agrowisata & Edukasi',
  'Waterpark & Pemandian',
];

/** Pendaftaran mitra saat ini khusus wisata di Provinsi Lampung. */
export const PROVINCE = 'Lampung';

export const LAMPUNG_REGIONS = [
  'Kabupaten Lampung Barat',
  'Kabupaten Lampung Selatan',
  'Kabupaten Lampung Tengah',
  'Kabupaten Lampung Timur',
  'Kabupaten Lampung Utara',
  'Kabupaten Mesuji',
  'Kabupaten Pesawaran',
  'Kabupaten Pesisir Barat',
  'Kabupaten Pringsewu',
  'Kabupaten Tanggamus',
  'Kabupaten Tulang Bawang',
  'Kabupaten Tulang Bawang Barat',
  'Kabupaten Way Kanan',
  'Kota Bandar Lampung',
  'Kota Metro',
];

/**
 * Hanya menerima link https ke Google Maps, karena link ini nanti diklik Super Admin.
 * Isi link (lokasi yang ditunjuk) tetap harus dicek manual.
 */
export function isGoogleMapsLink(text: string): boolean {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  if (host === 'maps.app.goo.gl') return path.length > 1;
  if (host === 'goo.gl') return path.startsWith('/maps/');
  if (/^maps\.google\.(com|co\.id)$/.test(host)) return path.length > 1 || url.search.length > 1;
  if (/^(www\.)?google\.(com|co\.id)$/.test(host)) return path === '/maps' || path.startsWith('/maps/');
  return false;
}

export const OPERATOR_TYPES: Record<OperatorType, { label: string; nibRequired: boolean; extraDoc?: DocumentKey }> = {
  perorangan: { label: 'Perorangan', nibRequired: true },
  badan_usaha: { label: 'Badan Usaha (PT / CV / Koperasi / Yayasan)', nibRequired: true, extraDoc: 'aktaPendirian' },
  bumdes: { label: 'BUMDes', nibRequired: true, extraDoc: 'skBumdes' },
  pokdarwis: { label: 'Pokdarwis (Kelompok Sadar Wisata)', nibRequired: false, extraDoc: 'skPokdarwis' },
  pemerintah: { label: 'UPTD / Pemerintah Daerah', nibRequired: false, extraDoc: 'skPenugasan' },
};

export const DOCUMENT_INFO: Record<DocumentKey, { label: string; hint: string }> = {
  ktp: { label: 'KTP penanggung jawab', hint: 'Foto asli, seluruh bagian terbaca' },
  nib: { label: 'NIB (Nomor Induk Berusaha)', hint: 'Dokumen NIB dari OSS' },
  npwp: { label: 'NPWP', hint: 'NPWP badan atau pribadi' },
  hakKelola: { label: 'Bukti hak kelola lokasi', hint: 'Sertifikat, perjanjian sewa / kerja sama, atau SK pengelolaan' },
  aktaPendirian: { label: 'Akta pendirian & pengesahan', hint: 'Akta notaris beserta SK pengesahan' },
  skBumdes: { label: 'SK / Peraturan Desa pembentukan BUMDes', hint: 'Ditandatangani Kepala Desa' },
  skPokdarwis: { label: 'SK Pokdarwis', hint: 'SK dari desa atau dinas pariwisata' },
  skPenugasan: { label: 'SK penugasan pengelola', hint: 'SK dari instansi berwenang' },
  sertifikatStandar: { label: 'Sertifikat Standar usaha pariwisata', hint: 'Jika dipersyaratkan untuk usaha Anda' },
  suratKuasa: { label: 'Surat kuasa / penunjukan', hint: 'Jika pendaftar bukan pemilik atau direktur' },
};

/** Daftar dokumen yang ditampilkan untuk jenis pengelola tertentu. */
export function getDocumentList(operatorType: OperatorType | ''): { key: DocumentKey; required: boolean }[] {
  const rule = operatorType ? OPERATOR_TYPES[operatorType] : null;
  return [
    { key: 'ktp', required: true },
    { key: 'nib', required: rule?.nibRequired ?? true },
    { key: 'npwp', required: true },
    { key: 'hakKelola', required: true },
    ...(rule?.extraDoc ? [{ key: rule.extraDoc, required: true }] : []),
    { key: 'sertifikatStandar', required: false },
    { key: 'suratKuasa', required: false },
  ];
}

export const emptyRegistration: RegistrationValues = {
  fullName: '',
  email: '',
  whatsapp: '',
  password: '',
  confirmPassword: '',
  destinationName: '',
  category: '',
  operatorType: '',
  operatorName: '',
  address: '',
  province: PROVINCE,
  city: '',
  district: '',
  village: '',
  landmark: '',
  placeId: '',
  lat: '',
  lng: '',
  nik: '',
  position: '',
  nibNumber: '',
  npwpNumber: '',
  agreeTruth: false,
  agreeData: false,
};

/** Isian form dari pengajuan sebelumnya. Password, berkas, dan persetujuan tidak ikut. */
export function valuesFromRegistration(item: MitraRegistration): RegistrationValues {
  const values: Record<string, string | boolean> = { ...emptyRegistration };
  const saved = item as unknown as Record<string, unknown>;
  for (const key of Object.keys(emptyRegistration)) {
    const value = saved[key];
    if (typeof value === 'string') values[key] = value;
  }
  values.province = PROVINCE;
  if (!LAMPUNG_REGIONS.includes(String(values.city))) values.city = '';
  return values as unknown as RegistrationValues;
}

export type RegistrationErrors = Partial<
  Record<keyof RegistrationValues | `doc_${DocumentKey}` | 'photos', string>
>;

export function validateFile(file: File, allowedTypes: string[]): string | null {
  if (!allowedTypes.includes(file.type)) {
    return allowedTypes.includes('application/pdf') ? 'Format harus JPG, PNG, atau PDF' : 'Format harus JPG atau PNG';
  }
  if (file.size > MAX_FILE_BYTES) return 'Ukuran file maksimal 2 MB';
  return null;
}

export function validateStep(step: number, values: RegistrationValues, files: RegistrationFiles): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const required = (key: keyof RegistrationValues, message: string) => {
    if (!String(values[key]).trim()) errors[key] = message;
  };

  if (step === 0) {
    const email = values.email.trim().toLowerCase();
    if (values.fullName.trim().length < 3) errors.fullName = 'Nama lengkap minimal 3 karakter';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid';
    else if (findRoleByEmail(email)) errors.email = 'Email ini sudah dipakai akun lain';
    else {
      // Pengajuan yang ditolak boleh dikirim ulang dengan email yang sama.
      const existing = findRegistrationByEmail(email);
      // Pengajuan lama tanpa password juga boleh dikirim ulang.
      if (existing?.passwordHash && getReview(existing).status !== 'REJECTED') errors.email = 'Email ini sudah mengajukan pendaftaran';
    }
    if (!/^\+?[0-9]{9,15}$/.test(values.whatsapp.replace(/[\s-]/g, ''))) {
      errors.whatsapp = 'Nomor tidak valid (9-15 angka)';
    }
    if (values.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Password minimal ${MIN_PASSWORD_LENGTH} karakter`;
    }
    if (!values.confirmPassword || values.confirmPassword !== values.password) {
      errors.confirmPassword = 'Konfirmasi password tidak cocok';
    }
  }

  if (step === 1) {
    required('destinationName', 'Nama tempat wisata wajib diisi');
    required('category', 'Pilih kategori wisata');
    required('operatorType', 'Pilih jenis pengelola');
    if (values.operatorType && values.operatorType !== 'perorangan') {
      required('operatorName', 'Nama badan pengelola wajib diisi');
    }
    required('address', 'Alamat jalan wajib diisi');
    required('city', 'Pilih kabupaten / kota');
    required('district', 'Kecamatan wajib diisi');
    required('village', 'Desa / kelurahan wajib diisi');
    if (!values.lat || !values.lng) errors.lat = 'Taruh titik pintu masuk di peta';
    if (files.photos.length === 0) errors.photos = 'Unggah minimal 1 foto lokasi';
  }

  if (step === 2) {
    if (!/^\d{16}$/.test(values.nik)) errors.nik = 'NIK harus 16 angka';
    required('position', 'Jabatan wajib diisi');
    const nibRequired = getDocumentList(values.operatorType).some((d) => d.key === 'nib' && d.required);
    if ((nibRequired || values.nibNumber) && !/^\d{13}$/.test(values.nibNumber)) {
      errors.nibNumber = 'NIB harus 13 angka';
    }
    if (!/^\d{15,16}$/.test(values.npwpNumber)) errors.npwpNumber = 'NPWP harus 15 atau 16 angka';
    for (const doc of getDocumentList(values.operatorType)) {
      if (doc.required && !files.documents[doc.key]) errors[`doc_${doc.key}`] = 'Dokumen wajib diunggah';
    }
    if (!values.agreeTruth) errors.agreeTruth = 'Wajib disetujui';
    if (!values.agreeData) errors.agreeData = 'Wajib disetujui';
  }

  return errors;
}

// ─── Penyimpanan (sementara, sebelum ada backend) ─────────────────────────

const NO_REGISTRATIONS: MitraRegistration[] = [];

/** Hanya pengajuan yang dibuat di browser ini. */
const getStoredRegistrations = () => readStored<MitraRegistration[]>(STORAGE_KEY, NO_REGISTRATIONS);

/** Pengajuan dengan email yang sama menggantikan data contoh. */
const withSeeds = (stored: MitraRegistration[]) => [
  ...stored,
  ...seedRegistrations.filter((seed) => !stored.some((item) => item.email === seed.email)),
];

export function getRegistrations(): MitraRegistration[] {
  return withSeeds(getStoredRegistrations());
}

export function findRegistrationByEmail(email: string): MitraRegistration | undefined {
  const target = email.trim().toLowerCase();
  return getRegistrations().find((item) => item.email === target);
}

const toMeta = ({ name, size, type }: File): FileMeta => ({ name, size, type });

/** Menyimpan pengajuan baru. Mengembalikan null jika penyimpanan browser gagal. */
export async function submitRegistration(
  values: RegistrationValues,
  files: RegistrationFiles
): Promise<MitraRegistration | null> {
  const { password, confirmPassword: _confirm, agreeTruth: _truth, agreeData: _data, ...data } = values;
  const now = new Date();

  const documents: MitraRegistration['documents'] = {};
  for (const { key } of getDocumentList(values.operatorType)) {
    const file = files.documents[key];
    if (file) documents[key] = toMeta(file);
  }

  const registration: MitraRegistration = {
    ...data,
    email: data.email.trim().toLowerCase(),
    category: data.category as MitraCategory,
    operatorType: data.operatorType as OperatorType,
    id: `MITRA-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`,
    passwordHash: await hashPassword(password),
    status: 'PENDING',
    submittedAt: now.toISOString(),
    documents,
    photos: files.photos.map(toMeta),
  };

  const previous = findRegistrationByEmail(registration.email);
  const previousStatus = previous ? getReview(previous).status : undefined;
  const others = getStoredRegistrations().filter((item) => item.email !== registration.email);
  if (!writeStored(STORAGE_KEY, [registration, ...others])) return null;

  addAuditLogEntry({
    id: `LOG-${String(now.getTime()).slice(-6)}`,
    timestamp: registration.submittedAt,
    executorId: registration.id,
    executorName: registration.fullName,
    executorEmail: registration.email,
    executorRole: 'Calon Mitra',
    actionType: 'REGISTER',
    mitraId: registration.id,
    mitraName: registration.destinationName,
    previousStatus,
    newStatus: 'PENDING',
    reason: previous ? 'Pengajuan Ulang Mitra' : 'Pengajuan Mitra Baru',
    details: previous ? `Menggantikan pengajuan sebelumnya (${previous.id}).` : undefined,
  });
  return registration;
}

// ─── Keputusan Super Admin (simulasi di browser yang sama) ────────────────

const REVIEW_KEY = 'ePloria_mitra_reviews';
const AUDIT_KEY = 'ePloria_audit_logs';

export type MitraReview = Pick<
  MitraAccount,
  'status' | 'reviewedAt' | 'reviewedBy' | 'rejectionReason' | 'rejectionNote' | 'suspensionReason'
>;

const NO_REVIEWS: Record<string, MitraReview> = {};

const readReviews = () => readStored<Record<string, MitraReview>>(REVIEW_KEY, NO_REVIEWS);

export function getReview(item: { id: string; status: MitraStatus }): MitraReview {
  return readReviews()[item.id] ?? seedReviews[item.id] ?? { status: item.status };
}

/** Mengganti keputusan sebelumnya. Mengembalikan false jika penyimpanan gagal. */
export function saveReview(mitraId: string, review: MitraReview): boolean {
  return writeStored(REVIEW_KEY, { ...readReviews(), [mitraId]: review });
}

export function addSimulatedRegistration(registration: MitraRegistration): boolean {
  return writeStored(STORAGE_KEY, [registration, ...getStoredRegistrations()]);
}

export function addAuditLogEntry(entry: AuditLogEntry): boolean {
  return writeStored(AUDIT_KEY, [entry, ...readStored(AUDIT_KEY, initialAuditLogs)]);
}

export function useAuditLogs(): AuditLogEntry[] {
  return useStoredValue(AUDIT_KEY, initialAuditLogs);
}

function formatRegistrationDate(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())} WIB`;
}

export function toMitraAccount(item: MitraRegistration): MitraAccount {
  return {
    id: item.id,
    destinationName: item.destinationName,
    category: item.category,
    address: [item.address, item.village && `Desa/Kel. ${item.village}`, `Kec. ${item.district}`]
      .filter(Boolean)
      .join(', '),
    district: item.district,
    city: item.city,
    province: item.province,
    coordinates: item.lat && item.lng ? `${item.lat}, ${item.lng}` : undefined,
    registrationDate: formatRegistrationDate(item.submittedAt),
    status: item.status,
    pic: {
      fullName: item.fullName,
      nik: item.nik,
      position: item.position,
      email: item.email,
      whatsapp: item.whatsapp,
    },
    registration: item,
  };
}

/** Pengajuan dari form dan data contoh, lengkap dengan keputusan terakhir. */
export function useMitraList(): MitraAccount[] {
  const registrations = useStoredValue(STORAGE_KEY, NO_REGISTRATIONS);
  const reviews = useStoredValue(REVIEW_KEY, NO_REVIEWS);
  return useMemo(
    () =>
      withSeeds(registrations)
        .map(toMitraAccount)
        .map((mitra) => ({
          ...mitra,
          ...seedReviews[mitra.id],
          ...reviews[mitra.id],
        })),
    [registrations, reviews]
  );
}
