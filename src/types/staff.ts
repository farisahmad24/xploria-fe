export type StaffRole = 'admin' | 'kasir';

/** Hak akses diatur per kelompok menu. */
export type AccessKey = 'info' | 'ulasan' | 'tiket' | 'loket' | 'validasi' | 'pengeluaran' | 'laporan';

export type StaffStatus = 'pending' | 'active' | 'inactive' | 'rejected';

export type StaffRecord = {
  id: string;
  /** Tempat wisata pemilik: 'demo' atau email mitra. */
  placeAccount: string;
  email: string;
  role: StaffRole;
  access: AccessKey[];
  status: StaffStatus;
  invitedAt: string;
  joinedAt?: string;
};

/** Akun wisatawan yang di sistem asli dibuat lewat aplikasi mobile. */
export type TravelerAccount = {
  email: string;
  name: string;
  phone: string;
  verified: boolean;
};
