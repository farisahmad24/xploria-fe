import type { MitraRegistration } from './mitraRegistration';

export type MitraStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';

export type MitraCategory =
  | 'Pantai & Bahari'
  | 'Pegunungan & Alam'
  | 'Taman Rekreasi & Hiburan'
  | 'Budaya & Sejarah'
  | 'Agrowisata & Edukasi'
  | 'Waterpark & Pemandian';

export interface MitraDocument {
  ktpUrl: string;
  ktpNumber: string;
  nibUrl: string;
  nibNumber: string;
  bankBookUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  documentType: 'NIB Berbasis Risiko' | 'SK Pokdarwis' | 'Izin Usaha Pariwisata (TDUP)';
  issueDate: string;
}

export interface MitraPIC {
  fullName: string;
  nik: string;
  position: string;
  email: string;
  whatsapp: string;
}

export interface MitraAccount {
  id: string;
  destinationName: string;
  category: MitraCategory;
  address: string;
  district: string;
  city: string;
  province: string;
  coordinates?: string;
  registrationDate: string;
  status: MitraStatus;
  pic: MitraPIC;
  /** Data contoh / simulasi. Pengajuan dari form memakai `registration`. */
  documents?: MitraDocument;
  registration?: MitraRegistration;
  description?: string;
  ticketPriceRange?: string;
  rejectionReason?: string;
  rejectionNote?: string;
  suspensionReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export type AuditAction =
  | 'APPROVE'
  | 'REJECT'
  | 'SUSPEND'
  | 'REACTIVATE'
  | 'REGISTER'
  | 'CHANGE_REQUEST'
  | 'CHANGE_APPROVE'
  | 'CHANGE_REJECT';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO 8601
  executorId: string;
  executorName: string;
  executorEmail: string;
  /** Kosong berarti Super Admin. */
  executorRole?: string;
  actionType: AuditAction;
  mitraId: string;
  mitraName: string;
  previousStatus?: MitraStatus;
  /** Kosong untuk entri yang tidak mengubah status mitra (perubahan data tempat). */
  newStatus?: MitraStatus;
  reason: string;
  details?: string;
}

export type SuperAdminTab =
  | 'validasi-mitra'
  | 'tempat-wisata'
  | 'perubahan-data'
  | 'aktivasi-online'
  | 'refund'
  | 'audit-log'
  | 'laporan-bug'
  | 'profil';
