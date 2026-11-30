import { demoDay } from '@/data/demoClock';
import type { StaffRecord, TravelerAccount } from '@/types/staff';

/** Akun wisatawan karangan (password: password123). Mewakili akun yang dibuat di aplikasi mobile. */
export const travelerAccounts: TravelerAccount[] = [
  { email: 'budi@contoh.id', name: 'Budi Santosa', phone: '081300000001', verified: true },
  { email: 'citra@contoh.id', name: 'Citra Anggraini', phone: '081300000002', verified: true },
  { email: 'rina@contoh.id', name: 'Rina Wijaya', phone: '081300000003', verified: true },
  { email: 'doni@contoh.id', name: 'Doni Pratama', phone: '081300000004', verified: false },
  { email: 'admin.wisata1@xploria.com', name: 'Admin Wisata 1', phone: '081398765432', verified: true },
  { email: 'kasir.wisata1@xploria.com', name: 'Kasir Wisata 1', phone: '085611223344', verified: true },
];

export const initialStaff: StaffRecord[] = [
  {
    id: 'STF-001',
    placeAccount: 'demo',
    email: 'admin.wisata1@xploria.com',
    role: 'admin',
    access: ['info', 'ulasan', 'pengeluaran'],
    status: 'active',
    invitedAt: demoDay(-200).toISOString(),
    joinedAt: demoDay(-199).toISOString(),
  },
  {
    id: 'STF-002',
    placeAccount: 'demo',
    email: 'kasir.wisata1@xploria.com',
    role: 'kasir',
    access: ['loket', 'validasi'],
    status: 'active',
    invitedAt: demoDay(-150).toISOString(),
    joinedAt: demoDay(-149).toISOString(),
  },
  {
    id: 'STF-003',
    placeAccount: 'demo',
    email: 'budi@contoh.id',
    role: 'kasir',
    access: ['loket', 'validasi'],
    status: 'pending',
    invitedAt: demoDay(-1).toISOString(),
  },
];
