import type { MitraCategory } from '@/types/superAdmin';

export type DayHours = { open: string; close: string; closed: boolean };

/** Data resmi: sudah diverifikasi, mitra hanya bisa mengubahnya lewat pengajuan. */
export type OfficialData = {
  name: string;
  category: MitraCategory;
  city: string;
  district: string;
  village: string;
  address: string;
  /** Titik pintu masuk / parkiran. null = belum diisi (data lama). */
  lat: number | null;
  lng: number | null;
};

export type Place = OfficialData & {
  id: string;
  /** Senin sampai Minggu. null = belum diisi. */
  hours: DayHours[] | null;
  visitMinutes: number;
  temporarilyClosed: boolean;
  /** 'demo' atau email mitra. null = belum ada pengelola. */
  managerAccount: string | null;
};

export type ChangeStatus = 'pending' | 'approved' | 'rejected';

export type ChangeRequest = {
  id: string;
  placeId: string;
  requesterName: string;
  requesterEmail: string;
  before: OfficialData;
  after: OfficialData;
  reason: string;
  status: ChangeStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
};
