/**
 * Data per akun selain tiket. Akun demo berisi data contoh, akun mitra baru mulai kosong.
 *
 * SEMENTARA disimpan di localStorage.
 * BACKEND: tiap data di bawah milik satu destinasi dan diambil dari API sesuai akun login.
 * - staf: /api/web/v1/staff
 * - pengeluaran & bagi hasil: /api/web/v1/management-reports/...
 * - profil destinasi: /api/web/v1/destinations/{id}/profile
 * - ulasan: /api/web/v1/reviews
 * - rekap close order: /api/web/v1/cashier-sessions/history
 */
import {
  initialDestinationInfo,
  initialOperationalExpenses,
  initialRevenueShare,
  initialReviews,
  initialStaffMembers,
} from '@/data/mockData';
import { initialCloseOrderRecaps } from '@/data/seedCloseOrders';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { DEMO_ACCOUNT, readAccountId, readMitraAccountInfo } from '@/lib/profile';
import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import type { DestinationInfo, OperationalExpense, RevenueShareItem, StaffMember, VisitorReview } from '@/types/roles';
import type { CloseOrderRecap } from '@/types/ticket';

/** Kunci penyimpanan khusus akun yang sedang login. */
export const accountKey = (name: string) => `xploria:${name}:v2:${readAccountId()}`;

export const isDemoAccount = () => readAccountId() === DEMO_ACCOUNT;

function accountStore<T>(name: string, demo: T, empty: T) {
  const fallback = () => (isDemoAccount() ? demo : empty);
  return {
    use: () => useStoredValue<T>(accountKey(name), fallback()),
    read: () => readStored<T>(accountKey(name), fallback()),
    save: (value: T) => writeStored(accountKey(name), value),
  };
}

const NONE: never[] = [];

export const staffStore = accountStore<StaffMember[]>('staff', initialStaffMembers, NONE);
export const expenseStore = accountStore<OperationalExpense[]>('expenses', initialOperationalExpenses, NONE);
export const shareStore = accountStore<RevenueShareItem[]>('revenue-share', initialRevenueShare, NONE);
export const reviewStore = accountStore<VisitorReview[]>('reviews', initialReviews, NONE);
export const recapStore = accountStore<CloseOrderRecap[]>('recaps', initialCloseOrderRecaps, NONE);

const emptyDestination: DestinationInfo = {
  images: [],
  name: '',
  tagline: '',
  location: '',
  openHours: '',
  description: '',
  importantNotice: '',
  facilities: [],
  contactPhone: '',
  contactEmail: '',
  managerContact: '',
  lowestTicketPrice: 0,
  bestOffer: '',
  rating: 0,
  totalReviews: 0,
  crowdPrediction: '',
  recommendation: '',
  rules: [],
};

// Profil awal akun mitra diisi dari data pendaftarannya.
const registeredDestinations = new Map<string, DestinationInfo>();
function newDestination(): DestinationInfo {
  const mitra = readMitraAccountInfo();
  if (!mitra) return emptyDestination;
  const cached = registeredDestinations.get(mitra.email);
  if (cached) return cached;

  const registration = findRegistrationByEmail(mitra.email);
  const info: DestinationInfo = {
    ...emptyDestination,
    name: mitra.destinationName,
    location: registration
      ? [registration.address, registration.district, registration.city, registration.province]
          .filter(Boolean)
          .join(', ')
      : '',
    contactPhone: mitra.phone,
    contactEmail: mitra.email,
    managerContact: mitra.fullName,
  };
  registeredDestinations.set(mitra.email, info);
  return info;
}

const destinationFallback = () => (isDemoAccount() ? initialDestinationInfo : newDestination());
export const destinationStore = {
  use: () => useStoredValue<DestinationInfo>(accountKey('destination'), destinationFallback()),
  save: (value: DestinationInfo) => writeStored(accountKey('destination'), value),
};
