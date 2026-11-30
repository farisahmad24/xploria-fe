import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import { getPlaces } from '@/lib/places';
import { DEMO_ACCOUNT, readStaffSessionInfo, startStaffSession } from '@/lib/profile';
import { findTraveler, useStaff } from '@/lib/staff';
import type { UserRole } from '@/types/roles';
import type { StaffRecord, StaffRole } from '@/types/staff';

/** Memulai sesi staf dan mengembalikan role yang dipakai aplikasi. */
export function beginStaffSession(record: StaffRecord, isDemoLogin: boolean): StaffRole {
  const traveler = findTraveler(record.email);
  startStaffSession({
    email: record.email,
    fullName: traveler?.name ?? record.email,
    phone: traveler?.phone ?? '',
    placeAccount: record.placeAccount,
    destinationName:
      record.placeAccount === DEMO_ACCOUNT
        ? getPlaces().find((place) => place.managerAccount === DEMO_ACCOUNT)?.name
        : (getPlaces().find((place) => place.managerAccount === record.placeAccount)?.name ??
          findRegistrationByEmail(record.placeAccount)?.destinationName),
    isDemoLogin,
  });
  return record.role;
}

/** Data staf yang sedang login. undefined jika sudah dihapus, null jika bukan staf. */
export function useCurrentStaff(role: UserRole | null): StaffRecord | null | undefined {
  const staff = useStaff();
  if (role !== 'admin' && role !== 'kasir') return null;
  // Sesi lama (sebelum ada sesi staf) memakai akun contoh sesuai role.
  const email = readStaffSessionInfo()?.email ?? `${role}.wisata1@xploria.com`;
  return staff.find((item) => item.email === email);
}
