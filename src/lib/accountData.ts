/**
 * Data per akun selain tiket. Akun demo berisi data contoh, akun mitra baru mulai kosong.
 *
 * SEMENTARA disimpan di localStorage.
 * BACKEND: tiap data di bawah milik satu destinasi dan diambil dari API sesuai akun login.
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
} from '@/data/mockData';
import { initialCloseOrderRecaps } from '@/data/seedCloseOrders';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { DEMO_ACCOUNT, readAccountId } from '@/lib/profile';
import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import type { DestinationInfo, OperationalExpense, RevenueShareConfig, VisitorReview } from '@/types/roles';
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

export const expenseStore = accountStore<OperationalExpense[]>('expenses', initialOperationalExpenses, NONE);
const NO_SHARE: RevenueShareConfig = { basis: 'kotor', recipients: [], transfers: {} };
export const shareStore = accountStore<RevenueShareConfig>('revenue-share-v2', initialRevenueShare, NO_SHARE);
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
  const account = readAccountId();
  const cached = registeredDestinations.get(account);
  if (cached) return cached;

  const registration = findRegistrationByEmail(account);
  if (!registration) return emptyDestination;
  const info: DestinationInfo = {
    ...emptyDestination,
    name: registration.destinationName,
    location: [registration.address, registration.district, registration.city, registration.province]
      .filter(Boolean)
      .join(', '),
    contactPhone: registration.whatsapp,
    contactEmail: registration.email,
    managerContact: registration.fullName,
  };
  registeredDestinations.set(account, info);
  return info;
}

const destinationFallback = () => (isDemoAccount() ? initialDestinationInfo : newDestination());
export const destinationStore = {
  use: () => useStoredValue<DestinationInfo>(accountKey('destination'), destinationFallback()),
  save: (value: DestinationInfo) => writeStored(accountKey('destination'), value),
};
