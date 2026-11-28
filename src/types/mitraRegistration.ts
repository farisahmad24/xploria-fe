import type { MitraCategory, MitraStatus } from '@/types/superAdmin';

export type OperatorType = 'perorangan' | 'badan_usaha' | 'bumdes' | 'pokdarwis' | 'pemerintah';

export type DocumentKey =
  | 'ktp'
  | 'nib'
  | 'npwp'
  | 'hakKelola'
  | 'aktaPendirian'
  | 'skBumdes'
  | 'skPokdarwis'
  | 'skPenugasan'
  | 'sertifikatStandar'
  | 'suratKuasa';

/** Hanya metadata. Isi file tidak disimpan di browser; unggah sungguhan menunggu backend. */
export type FileMeta = { name: string; size: number; type: string };

/** Isian form. Password tidak termasuk data yang disimpan. */
export type RegistrationValues = {
  // Akun
  fullName: string;
  email: string;
  whatsapp: string;
  password: string;
  confirmPassword: string;
  // Destinasi
  destinationName: string;
  category: MitraCategory | '';
  operatorType: OperatorType | '';
  operatorName: string;
  address: string;
  province: string;
  city: string;
  district: string;
  village: string;
  landmark: string;
  mapsLink: string;
  // Legalitas
  nik: string;
  position: string;
  nibNumber: string;
  npwpNumber: string;
  agreeTruth: boolean;
  agreeData: boolean;
};

export type RegistrationFiles = {
  documents: Partial<Record<DocumentKey, File>>;
  photos: File[];
};

export type MitraRegistration = Omit<
  RegistrationValues,
  'password' | 'confirmPassword' | 'category' | 'operatorType' | 'agreeTruth' | 'agreeData'
> & {
  id: string;
  /** SHA-256 untuk simulasi login. Pengajuan lama tidak memilikinya. */
  passwordHash?: string;
  status: MitraStatus;
  submittedAt: string;
  category: MitraCategory;
  operatorType: OperatorType;
  documents: Partial<Record<DocumentKey, FileMeta>>;
  photos: FileMeta[];
};
