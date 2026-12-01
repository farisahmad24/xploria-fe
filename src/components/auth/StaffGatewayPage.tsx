import type { ReactNode } from 'react';
import type { ToastFn } from '@/components/common/feedback';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';
import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import { getPlaces } from '@/lib/places';
import { ACCESS_GROUPS, ROLE_LABEL, effectiveAccess, findTraveler, isExpired, updateStaff, useStaff } from '@/lib/staff';
import type { StaffRecord } from '@/types/staff';

type Props = {
  email: string;
  onAccept: (record: StaffRecord) => void;
  onBackToLogin: () => void;
  onRegisterMitra: () => void;
  onToast: ToastFn;
};

/** Nama tempat wisata milik akun pengundang. */
const placeName = (account: string) =>
  getPlaces().find((place) => place.managerAccount === account)?.name ??
  findRegistrationByEmail(account)?.destinationName ??
  'tempat wisata';

const primary = 'rounded-full bg-[#286EF2] px-6 py-3 text-sm font-bold text-white hover:bg-blue-600';
const secondary = 'rounded-full bg-[#F0F4FA] px-6 py-3 text-sm font-bold text-slate-600 hover:bg-[#E4ECF7]';

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EBF0F8] p-4">
      <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/5 sm:p-8">
        <img src={logoHorizontal} alt="Xploria" className="h-9 w-auto" />
        <h1 className="text-2xl font-black tracking-tight text-slate-900">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** Untuk akun wisatawan yang login di web tetapi belum menjadi staf aktif. */
export default function StaffGatewayPage({ email, onAccept, onBackToLogin, onRegisterMitra, onToast }: Props) {
  const record = useStaff().find((item) => item.email === email);
  const name = findTraveler(email)?.name ?? email;

  if (record?.status === 'pending' && !isExpired(record)) {
    return (
      <Card title={`Halo, ${name}.`}>
        <p className="text-sm text-slate-600">
          Kamu diundang menjadi <b>{ROLE_LABEL[record.role]}</b> di <b>{placeName(record.placeAccount)}</b>.
        </p>
        <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Hak akses</p>
          <ul className="mt-1 list-disc pl-4">
            {ACCESS_GROUPS.filter((group) => effectiveAccess(record.role, record.access).includes(group.key)).map((group) => (
              <li key={group.key}>{group.label}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={primary}
            onClick={() => {
              const joined = { status: 'active' as const, joinedAt: new Date().toISOString() };
              if (!updateStaff(record.id, joined)) {
                onToast('Gagal menyimpan di browser ini.', 'error');
                return;
              }
              onAccept({ ...record, ...joined });
              onToast(`Undangan diterima. Kamu sekarang ${ROLE_LABEL[record.role]}.`);
            }}
          >
            Terima
          </button>
          <button
            type="button"
            className={secondary}
            onClick={() => {
              if (!updateStaff(record.id, { status: 'rejected' })) {
                onToast('Gagal menyimpan di browser ini.', 'error');
                return;
              }
              onToast('Undangan ditolak.', 'info');
              onBackToLogin();
            }}
          >
            Tolak
          </button>
          <button type="button" className="text-xs font-bold text-slate-400 hover:underline" onClick={onBackToLogin}>
            Nanti saja
          </button>
        </div>
      </Card>
    );
  }

  if (record?.status === 'inactive') {
    return (
      <Card title="Akses staf dinonaktifkan">
        <p className="text-sm text-slate-600">
          Akses stafmu di {placeName(record.placeAccount)} sudah dinonaktifkan. Hubungi Manajer tempat wisata.
        </p>
        <button type="button" className={secondary} onClick={onBackToLogin}>Keluar</button>
      </Card>
    );
  }

  return (
    <Card title={`Halo, ${name}.`}>
      <p className="text-sm text-slate-600">Akun ini belum punya akses ke web pengelola.</p>
      {record && isExpired(record) && (
        <p className="text-sm font-semibold text-amber-700">Undangan sebelumnya sudah kedaluwarsa. Minta Manajer mengirim ulang.</p>
      )}
      <ul className="list-disc space-y-1 pl-4 text-sm text-slate-600">
        <li>Wisatawan? Gunakan aplikasi Xploria.</li>
        <li>Staf tempat wisata? Minta Manajer mengundang email ini.</li>
        <li>
          Pengelola wisata?{' '}
          <button type="button" onClick={onRegisterMitra} className="font-bold text-[#286EF2] hover:underline">
            Ajukan jadi mitra
          </button>
        </li>
      </ul>
      <button type="button" className={secondary} onClick={onBackToLogin}>Keluar</button>
    </Card>
  );
}
