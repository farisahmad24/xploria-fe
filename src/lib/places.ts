/**
 * Daftar tempat wisata dan pengajuan perubahan data resmi.
 *
 * SEMENTARA disimpan di localStorage.
 *
 * BACKEND:
 * - Tempat: GET/POST /api/web/v1/super-admin/places, PUT .../{id}
 * - Pencarian saat pendaftaran: GET /api/web/v1/places?search=
 * - Info pengunjung oleh mitra (jam buka, lama kunjungan, tutup sementara):
 *   PUT /api/web/v1/destinations/{id}/profile
 * - Pengajuan perubahan data resmi (HANYA manajer): POST /api/web/v1/destinations/{id}/change-requests,
 *   disetujui lewat POST /api/web/v1/super-admin/change-requests/{id}/approve | /reject { reason }.
 * - Server harus menolak perubahan data resmi yang dikirim langsung oleh mitra,
 *   dan memastikan satu tempat hanya punya satu pengelola.
 */
import { initialPlaces } from '@/data/seedPlaces';
import { readStored, useStoredValue, writeStored } from '@/lib/localStore';
import { addAuditLogEntry, getRegistrations, getReview } from '@/lib/mitraRegistration';
import { readAccountId } from '@/lib/profile';
import type { MitraRegistration } from '@/types/mitraRegistration';
import type { ChangeRequest, DayHours, OfficialData, Place } from '@/types/place';

const PLACES_KEY = 'xploria:places:v2';
const CHANGES_KEY = 'xploria:place-changes:v1';
const NO_CHANGES: ChangeRequest[] = [];

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/** Perkiraan awal lama kunjungan per kategori (menit). */
export const VISIT_MINUTES: Record<OfficialData['category'], number> = {
  'Pantai & Bahari': 180,
  'Pegunungan & Alam': 120,
  'Taman Rekreasi & Hiburan': 150,
  'Budaya & Sejarah': 90,
  'Agrowisata & Edukasi': 120,
  'Waterpark & Pemandian': 180,
};

export const defaultHours = (): DayHours[] => DAY_NAMES.map(() => ({ open: '08:00', close: '17:00', closed: false }));

export const formatLocation = (place: OfficialData) =>
  [place.address, place.village, place.district, place.city, 'Lampung'].filter(Boolean).join(', ');

export const formatPoint = (lat: number | null, lng: number | null) =>
  lat === null || lng === null ? 'Belum diisi' : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export const osmLink = (lat: number, lng: number) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

export const hoursError = (hours: DayHours[]): string | null => {
  const wrong = hours.findIndex((day) => !day.closed && (!day.open || !day.close || day.close <= day.open));
  return wrong < 0 ? null : `Jam ${DAY_NAMES[wrong]} belum benar: jam tutup harus setelah jam buka.`;
};

export const toOfficial = ({ name, category, city, district, village, address, lat, lng }: OfficialData): OfficialData => ({
  name,
  category,
  city,
  district,
  village,
  address,
  lat,
  lng,
});

// ─── Penyimpanan ──────────────────────────────────────────────────────────

export const getPlaces = () => readStored<Place[]>(PLACES_KEY, initialPlaces);
export const usePlaces = () => useStoredValue<Place[]>(PLACES_KEY, initialPlaces);

/** Menambah atau mengganti satu tempat. Mengembalikan false jika penyimpanan gagal. */
export function savePlace(place: Place): boolean {
  const places = getPlaces();
  const exists = places.some((item) => item.id === place.id);
  return writeStored(
    PLACES_KEY,
    exists ? places.map((item) => (item.id === place.id ? place : item)) : [...places, place]
  );
}

export const newPlaceId = () => `TMP-${String(Date.now()).slice(-6)}`;

/** Tempat milik akun yang sedang login, atau null. */
export function useOwnPlace(): Place | null {
  const account = readAccountId();
  return usePlaces().find((place) => place.managerAccount === account) ?? null;
}

// ─── Klaim tempat ─────────────────────────────────────────────────────────

export type Availability = 'tersedia' | 'sudah-dikelola' | 'sedang-diajukan';

/** `ownEmail` dikecualikan agar pengajuan ulang tidak terhalang pengajuannya sendiri. */
export function placeAvailability(place: Place, ownEmail = ''): Availability {
  const email = ownEmail.trim().toLowerCase();
  if (place.managerAccount && place.managerAccount !== email) return 'sudah-dikelola';
  const claimed = getRegistrations().some(
    (item) => item.placeId === place.id && item.email !== email && getReview(item).status === 'PENDING'
  );
  return claimed ? 'sedang-diajukan' : 'tersedia';
}

const officialFromRegistration = (item: MitraRegistration): OfficialData => ({
  name: item.destinationName,
  category: item.category,
  city: item.city,
  district: item.district,
  village: item.village,
  address: item.address,
  lat: item.lat ? Number(item.lat) : null,
  lng: item.lng ? Number(item.lng) : null,
});

/**
 * Menghubungkan mitra yang disetujui ke tempatnya (klaim atau tempat baru).
 * Aman dipanggil berulang: tidak menulis apa pun jika sudah terhubung.
 */
export function linkApprovedMitra(registration: MitraRegistration): boolean {
  const places = getPlaces();
  if (places.some((place) => place.managerAccount === registration.email)) return true;

  const official = officialFromRegistration(registration);
  const claimed = places.find((place) => place.id === registration.placeId && !place.managerAccount);
  if (claimed) {
    return savePlace({
      ...claimed,
      ...official,
      lat: official.lat ?? claimed.lat,
      lng: official.lng ?? claimed.lng,
      managerAccount: registration.email,
    });
  }
  return savePlace({
    ...official,
    id: newPlaceId(),
    hours: null,
    visitMinutes: VISIT_MINUTES[official.category],
    temporarilyClosed: false,
    managerAccount: registration.email,
  });
}

// ─── Pengajuan perubahan data resmi ───────────────────────────────────────

export const useChangeRequests = () => useStoredValue<ChangeRequest[]>(CHANGES_KEY, NO_CHANGES);
const getChangeRequests = () => readStored<ChangeRequest[]>(CHANGES_KEY, NO_CHANGES);

export function submitChangeRequest(
  data: Pick<ChangeRequest, 'placeId' | 'requesterName' | 'requesterEmail' | 'before' | 'after' | 'reason'>
): boolean {
  const list = getChangeRequests();
  // Satu pengajuan menunggu per tempat.
  if (list.some((item) => item.placeId === data.placeId && item.status === 'pending')) return false;
  const request: ChangeRequest = {
    ...data,
    id: `UBH-${String(Date.now()).slice(-6)}`,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  if (!writeStored(CHANGES_KEY, [request, ...list])) return false;
  addAuditLogEntry({
    id: `LOG-${String(Date.now()).slice(-6)}`,
    timestamp: request.submittedAt,
    executorId: request.id,
    executorName: request.requesterName,
    executorEmail: request.requesterEmail,
    executorRole: 'Manajer',
    actionType: 'CHANGE_REQUEST',
    mitraId: request.placeId,
    mitraName: request.before.name,
    reason: 'Pengajuan perubahan data tempat',
    details: request.reason,
  });
  return true;
}

export function reviewChangeRequest(id: string, status: 'approved' | 'rejected', note: string): boolean {
  const list = getChangeRequests();
  const request = list.find((item) => item.id === id && item.status === 'pending');
  if (!request) return false;
  if (status === 'approved') {
    const place = getPlaces().find((item) => item.id === request.placeId);
    if (!place || !savePlace({ ...place, ...request.after })) return false;
  }
  return writeStored(
    CHANGES_KEY,
    list.map((item) =>
      item.id === id ? { ...item, status, reviewNote: note, reviewedAt: new Date().toISOString() } : item
    )
  );
}
