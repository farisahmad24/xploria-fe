import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Mail, UserPlus, X } from 'lucide-react';
import Alert from '@/components/common/Alert';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import {
  ACCESS_GROUPS,
  DEFAULT_ACCESS,
  INVITE_DAYS,
  ROLE_LABEL,
  effectiveAccess,
  findTraveler,
  isReportViewer,
  inviteError,
  inviteExpiresAt,
  inviteStaff,
  isExpired,
  removeStaff,
  updateStaff,
  useStaff,
} from '@/lib/staff';
import { readAccountId } from '@/lib/profile';
import type { AccessKey, StaffRecord, StaffRole } from '@/types/staff';

type Props = { destinationName: string; onToast: ToastFn };

type View =
  | { page: 'list' }
  | { page: 'invite' }
  | { page: 'edit'; record: StaffRecord };

const statusBadge = (record: StaffRecord): [string, string] => {
  if (isExpired(record)) return ['Kedaluwarsa', 'bg-slate-100 text-slate-600'];
  if (record.status === 'pending') {
    return [`Menunggu s.d. ${inviteExpiresAt(record).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`, 'bg-amber-50 text-amber-700'];
  }
  if (record.status === 'rejected') return ['Ditolak', 'bg-rose-50 text-rose-700'];
  if (record.status === 'inactive') return ['Nonaktif', 'bg-slate-100 text-slate-600'];
  return ['Aktif', 'bg-emerald-50 text-emerald-700'];
};

const accessSummary = (access: AccessKey[]) =>
  ACCESS_GROUPS.filter((group) => access.includes(group.key))
    .map((group) => group.label)
    .join(', ') || 'Belum ada akses';

const actionClass = 'whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50';
const primaryClass = 'inline-flex w-fit items-center gap-2 rounded-xl bg-[#286EF2] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600';

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
      <ArrowLeft className="h-4 w-4" />
      Kembali ke daftar staf
    </button>
  );
}

export default function StaffManagementView({ destinationName, onToast }: Props) {
  const account = readAccountId();
  const staff = useStaff().filter((item) => item.placeAccount === account);
  const table = useTablePager(staff);
  const [view, setView] = useState<View>({ page: 'list' });
  const [removing, setRemoving] = useState<StaffRecord | null>(null);
  const [editing, setEditing] = useState<StaffRecord | null>(null);
  const [toggling, setToggling] = useState<StaffRecord | null>(null);
  const deactivating = toggling?.status === 'active';
  const [emailPreview, setEmailPreview] = useState<StaffRecord | null>(null);
  const back = () => setView({ page: 'list' });

  const report = (saved: boolean, message: string) =>
    onToast(saved ? message : 'Gagal menyimpan di browser ini.', saved ? 'success' : 'error');

  if (view.page === 'invite' || view.page === 'edit') {
    return (
      <StaffForm
        initial={view.page === 'edit' ? view.record : null}
        placeAccount={account}
        onBack={back}
        onInvite={(email, role, access) => {
          const record = inviteStaff({ placeAccount: account, email, role, access });
          // Sukses cukup lewat popup; toast di tengah layar akan menutupinya.
          if (!record) return report(false, '');
          setEmailPreview(record);
          back();
        }}
        onSave={(id, role, access) => {
          report(updateStaff(id, { role, access }), 'Hak akses diperbarui. Berlaku saat staf membuka menu berikutnya.');
          back();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Akun Staf</h1>
          <p className="text-sm text-slate-500">Undang akun wisatawan menjadi Admin atau Kasir, lalu atur hak aksesnya.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <TableSize {...table.pager} />
          <button type="button" onClick={() => setView({ page: 'invite' })} className={primaryClass}>
            <UserPlus className="h-4 w-4" />
            Undang Staf
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-12 px-3 py-4 text-center">No</th>
                {['Staf', 'Role', 'Hak akses', 'Status', 'Aksi'].map((title) => (
                  <th key={title} className="px-5 py-4">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">Belum ada staf.</td>
                </tr>
              )}
              {table.rows.map((record, index) => {
                const [label, tone] = statusBadge(record);
                const waiting = record.status === 'pending' || record.status === 'rejected';
                return (
                  <tr key={record.id}>
                    <td className="w-12 px-3 py-4 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{findTraveler(record.email)?.name ?? 'Belum mendaftar'}</p>
                      <p className="text-xs text-slate-400">{record.email}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold">{ROLE_LABEL[record.role]}</td>
                    <td className="max-w-xs px-5 py-4 text-xs">{accessSummary(effectiveAccess(record.role, record.access))}</td>
                    <td className="px-5 py-4">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => setEditing(record)} className={actionClass}>
                          Ubah akses
                        </button>
                        {waiting && (
                          <button
                            type="button"
                            className={actionClass}
                            onClick={() => {
                              const next = { status: 'pending' as const, invitedAt: new Date().toISOString() };
                              if (updateStaff(record.id, next)) setEmailPreview({ ...record, ...next });
                              else report(false, '');
                            }}
                          >
                            Kirim ulang
                          </button>
                        )}
                        {record.status === 'active' && (
                          <button type="button" className={actionClass} onClick={() => setToggling(record)}>
                            Nonaktifkan
                          </button>
                        )}
                        {record.status === 'inactive' && (
                          <button type="button" className={actionClass} onClick={() => setToggling(record)}>
                            Aktifkan
                          </button>
                        )}
                        <button type="button" onClick={() => setRemoving(record)} className="whitespace-nowrap rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50">
                          {record.status === 'pending' ? 'Batalkan' : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePager {...table.pager} />
      </div>

      <ConfirmDialog
        open={removing !== null}
        title={removing?.status === 'pending' ? 'Batalkan Undangan' : 'Hapus Staf'}
        message={removing ? `${removing.email} tidak akan bisa masuk sebagai staf. Akun wisatawannya tetap ada.` : ''}
        confirmLabel="Ya, Lanjutkan"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) report(removeStaff(removing.id), `${removing.email} dikeluarkan dari daftar staf.`);
          setRemoving(null);
        }}
      />

      <ConfirmDialog
        open={editing !== null}
        tone="info"
        title="Ubah Akses Staf?"
        message={editing ? `Yakin ingin mengubah role dan hak akses ${editing.email}?` : ''}
        confirmLabel="Ya, Lanjutkan"
        onCancel={() => setEditing(null)}
        onConfirm={() => {
          if (editing) setView({ page: 'edit', record: editing });
          setEditing(null);
        }}
      />

      <ConfirmDialog
        open={toggling !== null}
        tone={deactivating ? 'error' : 'info'}
        title={deactivating ? 'Nonaktifkan Staf?' : 'Aktifkan Staf?'}
        message={
          toggling
            ? deactivating
              ? `Yakin ingin menonaktifkan ${toggling.email}? Staf ini tidak bisa masuk sampai diaktifkan kembali.`
              : `Yakin ingin mengaktifkan ${toggling.email}? Staf ini bisa masuk lagi dengan hak akses sebelumnya.`
            : ''
        }
        confirmLabel={deactivating ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
        onCancel={() => setToggling(null)}
        onConfirm={() => {
          if (toggling) {
            report(
              updateStaff(toggling.id, { status: deactivating ? 'inactive' : 'active' }),
              deactivating ? 'Staf dinonaktifkan.' : 'Staf diaktifkan kembali.'
            );
          }
          setToggling(null);
        }}
      />

      {emailPreview && (
        <EmailPreview record={emailPreview} destinationName={destinationName} onClose={() => setEmailPreview(null)} />
      )}
    </div>
  );
}

function StaffForm({
  initial,
  placeAccount,
  onBack,
  onInvite,
  onSave,
}: {
  initial: StaffRecord | null;
  placeAccount: string;
  onBack: () => void;
  onInvite: (email: string, role: StaffRole, access: AccessKey[]) => void;
  onSave: (id: string, role: StaffRole, access: AccessKey[]) => void;
}) {
  const [email, setEmail] = useState(initial?.email ?? '');
  const [role, setRole] = useState<StaffRole>(initial?.role ?? 'kasir');
  const [access, setAccess] = useState<AccessKey[]>(initial?.access ?? DEFAULT_ACCESS.kasir);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      (initial ? null : inviteError(email, placeAccount)) ?? (access.length === 0 ? 'Centang minimal satu hak akses.' : null);
    if (problem) {
      setError(problem);
      return;
    }
    if (initial) setConfirming(true);
    else onInvite(email.trim().toLowerCase(), role, access);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <BackButton onClick={onBack} />
      <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{initial ? 'Ubah Role & Hak Akses' : 'Undang Staf'}</h1>

      <div className="grid gap-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 md:grid-cols-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Email akun wisatawan
          <input
            type="email"
            value={email}
            readOnly={!!initial}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
            placeholder="nama@email.com"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold normal-case tracking-normal text-slate-800 read-only:bg-slate-50 read-only:text-slate-500 focus:border-[#286EF2] focus:outline-none"
          />
        </label>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Role
          <select
            value={role}
            onChange={(e) => {
              const next = e.target.value as StaffRole;
              setRole(next);
              setAccess(DEFAULT_ACCESS[next]);
              setError('');
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold normal-case tracking-normal text-slate-800"
          >
            <option value="admin">Admin</option>
            <option value="kasir">Kasir</option>
          </select>
        </label>

        <fieldset className="min-w-0 md:col-span-2">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">Hak akses</legend>
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            {ACCESS_GROUPS.map((group) => {
              // Akses laporan Admin melekat pada role (hanya lihat), tidak bisa dicabut.
              const locked = group.key === 'laporan' && isReportViewer(role);
              return (
                <label key={group.key} className={`flex items-start gap-3 rounded-2xl border border-slate-200 px-4 py-3 ${locked ? 'cursor-default' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    checked={locked || access.includes(group.key)}
                    disabled={locked}
                    onChange={(e) => {
                      setAccess((current) =>
                        e.target.checked ? [...current, group.key] : current.filter((key) => key !== group.key)
                      );
                      setError('');
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#286EF2]"
                  />
                  <span>
                    <span className="block text-sm font-bold text-slate-800">{group.label}</span>
                    <span className="block text-xs text-slate-500">
                      {locked ? 'Admin selalu bisa melihat laporan, tanpa cetak atau ekspor' : group.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Selalu khusus Manajer: akun staf, pembagian hasil, rekening pencairan, dan pengajuan data resmi.
          </p>
        </fieldset>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      <button type="submit" className={primaryClass}>
        {initial ? 'Simpan' : 'Kirim Undangan'}
      </button>

      {initial && (
        <ConfirmDialog
          open={confirming}
          tone="info"
          title="Simpan Perubahan Akses?"
          message={`Yakin ingin mengubah role dan hak akses ${initial.email} menjadi ${ROLE_LABEL[role]}? Perubahan berlaku saat staf membuka menu berikutnya.`}
          confirmLabel="Ya, Simpan"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onSave(initial.id, role, access);
          }}
        />
      )}
    </form>
  );
}

function EmailPreview({ record, destinationName, onClose }: { record: StaffRecord; destinationName: string; onClose: () => void }) {
  const registered = !!findTraveler(record.email);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="animate-fadeIn fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pratinjau email undangan"
        className="animate-scaleUp relative flex max-h-[90vh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-black text-slate-900">Undangan Berhasil Dibuat</h3>
          <button type="button" autoFocus onClick={onClose} aria-label="Tutup" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <article className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500">
            <p className="flex flex-wrap items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> Kepada: <b className="break-all text-slate-800">{record.email}</b>
            </p>
            <p className="mt-1">Subjek: Undangan menjadi {ROLE_LABEL[record.role]} di {destinationName}</p>
          </div>
          <div className="space-y-3 p-5 text-sm text-slate-700">
            <p>Halo,</p>
            <p>
              Kamu diundang menjadi <b>{ROLE_LABEL[record.role]}</b> di <b>{destinationName}</b>.
            </p>
            <p className="inline-block rounded-xl bg-[#286EF2] px-4 py-2 text-xs font-bold text-white">Buka undangan</p>
            <p>
              {registered
                ? 'Masuk ke web pengelola dengan akun Xploria kamu, lalu pilih Terima atau Tolak.'
                : 'Belum punya akun? Daftar di aplikasi Xploria dengan email ini, lalu masuk ke web pengelola.'}
            </p>
            <p className="text-xs text-slate-400">
              Berlaku {INVITE_DAYS} hari, sampai {inviteExpiresAt(record).toLocaleDateString('id-ID', { dateStyle: 'long' })}.
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}
