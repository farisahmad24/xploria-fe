/**
 * Data contoh pengajuan mitra, bentuknya sama dengan hasil form registrasi.
 * Semua nama, nomor identitas, dan berkas adalah karangan.
 */
import { initialPlaces } from '@/data/seedPlaces';
import type { FileMeta, MitraRegistration, OperatorType, DocumentKey } from '@/types/mitraRegistration';
import type { OfficialData } from '@/types/place';
import type { AuditLogEntry, MitraStatus } from '@/types/superAdmin';

/** SHA-256 dari "password123", agar akun contoh bisa dicoba login. */
const DEMO_HASH = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f';

const file = (name: string, size = 240_000): FileMeta => ({
  name,
  size,
  type: name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
});

const documents = (extra?: DocumentKey): MitraRegistration['documents'] => ({
  ktp: file('ktp.jpg'),
  nib: file('nib.pdf'),
  npwp: file('npwp.pdf'),
  hakKelola: file('bukti-hak-kelola.pdf', 520_000),
  ...(extra ? { [extra]: file(`${extra}.pdf`, 410_000) } : {}),
});

const placeData = (id: string): OfficialData & { placeId: string } => {
  const place = initialPlaces.find((item) => item.id === id)!;
  return { ...place, placeId: id };
};

type Seed = {
  id: string;
  status: MitraStatus;
  submittedAt: string;
  destination: OfficialData & { placeId: string };
  operatorType: OperatorType;
  operatorName: string;
  fullName: string;
  position: string;
  email: string;
  whatsapp: string;
  nik: string;
  extraDoc?: DocumentKey;
};

const registration = ({ destination, extraDoc, ...seed }: Seed): MitraRegistration => ({
  ...seed,
  passwordHash: DEMO_HASH,
  destinationName: destination.name,
  category: destination.category,
  province: 'Lampung',
  city: destination.city,
  district: destination.district,
  village: destination.village,
  address: destination.address,
  landmark: '',
  placeId: destination.placeId,
  lat: destination.lat === null ? '' : String(destination.lat),
  lng: destination.lng === null ? '' : String(destination.lng),
  nibNumber: `02201088${seed.nik.slice(-5)}`,
  npwpNumber: `0123456${seed.nik.slice(-8)}`,
  documents: documents(extraDoc),
  photos: [file('foto-lokasi-1.jpg', 780_000), file('foto-lokasi-2.jpg', 640_000)],
});

export const seedRegistrations: MitraRegistration[] = [
  registration({
    id: 'MITRA-2026-003',
    status: 'PENDING',
    submittedAt: '2026-11-28T09:15:00+07:00',
    destination: {
      placeId: '',
      name: 'Curug Embun Pagi',
      category: 'Pegunungan & Alam',
      city: 'Kabupaten Lampung Utara',
      district: 'Tanjung Raja',
      village: 'Sinar Jaya',
      address: 'Jl. Lembah Sejuk Dusun 2',
      lat: -4.8921,
      lng: 104.6934,
    },
    operatorType: 'perorangan',
    operatorName: '',
    fullName: 'Rudi Hartawan',
    position: 'Pemilik',
    email: 'rudi.curug@contoh.id',
    whatsapp: '081200000003',
    nik: '1803011204850003',
  }),
  registration({
    id: 'MITRA-2026-002',
    status: 'PENDING',
    submittedAt: '2026-11-27T14:30:00+07:00',
    destination: placeData('TMP-003'),
    operatorType: 'pokdarwis',
    operatorName: 'Pokdarwis Kabut Lestari',
    fullName: 'Siti Rahmawati',
    position: 'Ketua',
    email: 'siti.bukit@contoh.id',
    whatsapp: '081200000002',
    nik: '1806022008900002',
    extraDoc: 'skPokdarwis',
  }),
  registration({
    id: 'MITRA-2026-001',
    status: 'PENDING',
    submittedAt: '2026-11-26T10:05:00+07:00',
    destination: placeData('TMP-002'),
    operatorType: 'bumdes',
    operatorName: 'BUMDes Sukamaju Bahari',
    fullName: 'Ahmad Fauzi',
    position: 'Direktur BUMDes',
    email: 'ahmad.karang@contoh.id',
    whatsapp: '081200000001',
    nik: '1809010506880001',
    extraDoc: 'skBumdes',
  }),
  registration({
    id: 'MITRA-2026-004',
    status: 'REJECTED',
    submittedAt: '2026-11-18T08:40:00+07:00',
    destination: placeData('TMP-004'),
    operatorType: 'perorangan',
    operatorName: '',
    fullName: 'Dedi Kurniawan',
    position: 'Pengelola',
    email: 'dedi.airterjun@contoh.id',
    whatsapp: '081200000004',
    nik: '1804031707870004',
  }),
  registration({
    id: 'MITRA-2026-005',
    status: 'ACTIVE',
    submittedAt: '2026-10-20T11:00:00+07:00',
    destination: placeData('TMP-005'),
    operatorType: 'badan_usaha',
    operatorName: 'CV Bunga Warna Rekreasi',
    fullName: 'Maya Lestari',
    position: 'Direktur',
    email: 'maya.taman@contoh.id',
    whatsapp: '081200000005',
    nik: '1871011002890005',
    extraDoc: 'aktaPendirian',
  }),
  registration({
    id: 'MITRA-2026-006',
    status: 'SUSPENDED',
    submittedAt: '2026-09-05T13:20:00+07:00',
    destination: placeData('TMP-008'),
    operatorType: 'badan_usaha',
    operatorName: 'PT Telaga Ceria Wisata',
    fullName: 'Bambang Setiawan',
    position: 'General Manager',
    email: 'bambang.telaga@contoh.id',
    whatsapp: '081200000006',
    nik: '1872022509780006',
    extraDoc: 'aktaPendirian',
  }),
  // Pemilik akun demo.
  registration({
    id: 'MITRA-2026-007',
    status: 'ACTIVE',
    submittedAt: '2026-08-12T09:00:00+07:00',
    destination: placeData('TMP-001'),
    operatorType: 'badan_usaha',
    operatorName: 'PT Xploria Bahari Nusantara',
    fullName: 'Manajer Wisata 1',
    position: 'Direktur Operasional',
    email: 'wisata1@xploria.com',
    whatsapp: '081200000007',
    nik: '1801041209840007',
    extraDoc: 'aktaPendirian',
  }),
];

type Decision = {
  status: MitraStatus;
  reviewedAt: string;
  reviewedBy: string;
  rejectionReason?: string;
  rejectionNote?: string;
  suspensionReason?: string;
};

/** Keputusan Super Admin atas pengajuan contoh yang sudah diproses. */
export const seedReviews: Record<string, Decision> = {
  'MITRA-2026-004': {
    status: 'REJECTED',
    reviewedAt: '19 Nov 2026, 10.00',
    reviewedBy: 'Super Admin',
    rejectionReason: 'Bukti hak kelola lokasi tidak memadai',
    rejectionNote: 'Mohon unggah surat perjanjian kerja sama atau SK pengelolaan yang masih berlaku.',
  },
  'MITRA-2026-005': { status: 'ACTIVE', reviewedAt: '21 Okt 2026, 09.30', reviewedBy: 'Super Admin' },
  'MITRA-2026-006': {
    status: 'SUSPENDED',
    reviewedAt: '24 Nov 2026, 16.00',
    reviewedBy: 'Super Admin',
    suspensionReason: 'Pemeriksaan laporan selisih penjualan tiket.',
  },
  'MITRA-2026-007': { status: 'ACTIVE', reviewedAt: '13 Agu 2026, 10.15', reviewedBy: 'Super Admin' },
};

const byAdmin = { executorId: 'SA-001', executorName: 'Super Admin', executorEmail: 'superadmin@xploria.com' };

const submitted = (item: MitraRegistration, index: number): AuditLogEntry => ({
  id: `LOG-SUB-${index + 1}`,
  timestamp: item.submittedAt,
  executorId: item.id,
  executorName: item.fullName,
  executorEmail: item.email,
  executorRole: 'Calon Mitra',
  actionType: 'REGISTER',
  mitraId: item.id,
  mitraName: item.destinationName,
  newStatus: 'PENDING',
  reason: 'Pengajuan Mitra Baru',
});

export const initialAuditLogs: AuditLogEntry[] = [
  {
    ...byAdmin,
    id: 'LOG-DEC-3',
    timestamp: '2026-11-24T16:00:00+07:00',
    actionType: 'SUSPEND',
    mitraId: 'MITRA-2026-006',
    mitraName: 'Waterpark Telaga Ceria',
    previousStatus: 'ACTIVE',
    newStatus: 'SUSPENDED',
    reason: 'Pembekuan Akun Operasional: Pemeriksaan laporan selisih penjualan tiket.',
  },
  {
    ...byAdmin,
    id: 'LOG-DEC-2',
    timestamp: '2026-11-19T10:00:00+07:00',
    actionType: 'REJECT',
    mitraId: 'MITRA-2026-004',
    mitraName: 'Air Terjun Tirta Rimba',
    previousStatus: 'PENDING',
    newStatus: 'REJECTED',
    reason: 'Penolakan Berkas: Bukti hak kelola lokasi tidak memadai',
  },
  {
    ...byAdmin,
    id: 'LOG-DEC-1',
    timestamp: '2026-10-21T09:30:00+07:00',
    actionType: 'APPROVE',
    mitraId: 'MITRA-2026-005',
    mitraName: 'Taman Rekreasi Bunga Warna',
    previousStatus: 'PENDING',
    newStatus: 'ACTIVE',
    reason: 'Persetujuan & Pengaktifan Akun Mitra',
  },
  ...seedRegistrations.map(submitted),
];
