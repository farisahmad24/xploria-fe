import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import Alert from '@/components/common/Alert';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import { shareStore } from '@/lib/accountData';
import { formatRupiah } from '@/lib/bookings';
import { monthName } from '@/lib/reportPeriod';
import type { RevenueShareConfig, RevenueShareRecipient } from '@/types/roles';

// BACKEND: GET/PUT /api/web/v1/management-reports/revenue-sharing (HANYA manajer),
// POST .../transfers { month, recipient_id }. Server menghitung nominalnya sendiri
// dan menolak total porsi di atas 100%.

type Props = {
  revenue: number;
  netIncome: number;
  /** 'YYYY-MM' jika periodenya satu bulan penuh. */
  month: string | null;
  onToast: ToastFn;
};

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold normal-case tracking-normal text-slate-800 focus:border-[#286EF2] focus:outline-none';

export default function RevenueShareSection({ revenue, netIncome, month, onToast }: Props) {
  const config = shareStore.use();
  const [editing, setEditing] = useState<RevenueShareRecipient | 'new' | null>(null);
  const [name, setName] = useState('');
  const [percentage, setPercentage] = useState('');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<RevenueShareRecipient | null>(null);

  const table = useTablePager(config.recipients);

  // Laba negatif tidak dibagikan.
  const base = Math.max(0, config.basis === 'bersih' ? netIncome : revenue);
  const amountOf = (percent: number) => Math.round((base * percent) / 100);
  const totalPercentage = config.recipients.reduce((total, item) => total + item.sharePercentage, 0);
  const transfers = (month && config.transfers[month]) || {};

  const save = (next: RevenueShareConfig, message: string) => {
    const saved = shareStore.save(next);
    onToast(saved ? message : 'Gagal menyimpan di browser ini.', saved ? 'success' : 'error');
    return saved;
  };

  const open = (recipient: RevenueShareRecipient | 'new') => {
    setEditing(recipient);
    setName(recipient === 'new' ? '' : recipient.entity);
    setPercentage(recipient === 'new' ? '' : String(recipient.sharePercentage));
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(percentage);
    const others = config.recipients
      .filter((item) => editing === 'new' || item.id !== editing?.id)
      .reduce((total, item) => total + item.sharePercentage, 0);
    const problem =
      name.trim().length < 3
        ? 'Nama penerima minimal 3 karakter.'
        : !Number.isInteger(value) || value < 1 || value > 100
          ? 'Porsi harus angka bulat 1 sampai 100.'
          : others + value > 100
            ? `Total porsi melebihi 100%. Sisa yang tersedia ${100 - others}%.`
            : '';
    setError(problem);
    if (problem) return;
    const item = { entity: name.trim(), sharePercentage: value };
    const recipients =
      editing === 'new'
        ? [...config.recipients, { ...item, id: `rs-${Date.now()}` }]
        : config.recipients.map((entry) => (entry.id === editing?.id ? { ...entry, ...item } : entry));
    if (save({ ...config, recipients }, 'Penerima bagi hasil disimpan.')) setEditing(null);
  };

  const markTransferred = (recipient: RevenueShareRecipient) => {
    if (!month) return;
    save(
      {
        ...config,
        transfers: {
          ...config.transfers,
          [month]: {
            ...transfers,
            [recipient.id]: { at: new Date().toISOString(), amount: amountOf(recipient.sharePercentage) },
          },
        },
      },
      `${recipient.entity} ditandai sudah ditransfer untuk ${monthName(month)}.`
    );
  };

  if (editing) {
    return (
      <form onSubmit={submit} noValidate className="max-w-xl space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <h2 className="text-base font-black text-slate-900">{editing === 'new' ? 'Tambah Penerima' : 'Ubah Penerima'}</h2>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Nama penerima
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Misal: Kas Desa" />
        </label>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Porsi (%)
          <input type="number" min={1} max={100} value={percentage} onChange={(e) => setPercentage(e.target.value)} className={inputClass} />
        </label>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex gap-2">
          <button type="submit" className="rounded-xl bg-[#286EF2] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600">Simpan</button>
          <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600">Batal</button>
        </div>
      </form>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-ocean-100 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-ocean-100 p-5 sm:flex-row sm:items-end sm:justify-between">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Dasar perhitungan
          <select
            value={config.basis}
            onChange={(e) => save({ ...config, basis: e.target.value as RevenueShareConfig['basis'] }, 'Dasar perhitungan diubah.')}
            className={`${inputClass} sm:w-72`}
          >
            <option value="kotor">Pendapatan kotor</option>
            <option value="bersih">Laba bersih (setelah pengeluaran)</option>
          </select>
        </label>
        <p className="text-sm text-slate-600">
          Nilai yang dibagi: <b className="text-slate-900">{formatRupiah(base)}</b>
        </p>
        <TableSize {...table.pager} />
        <button type="button" onClick={() => open('new')} disabled={totalPercentage >= 100} className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#286EF2] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50">
          <Plus className="h-4 w-4" />
          Tambah Penerima
        </button>
      </div>

      {!month && (
        <p className="bg-amber-50 px-5 py-2 text-xs font-semibold text-amber-800">
          Status transfer hanya tersedia jika periodenya satu bulan penuh.
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-ocean-50/70 text-xs font-semibold uppercase tracking-wider text-ocean-800">
            <tr>
              <th className="w-12 px-3 py-3 text-center">No</th>
              {['Penerima', 'Porsi', 'Nominal', 'Status', 'Aksi'].map((title) => (
                <th key={title} className="px-5 py-3">{title}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {config.recipients.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-400">Belum ada penerima bagi hasil.</td>
              </tr>
            )}
            {table.rows.map((item, index) => {
              const transfer = transfers[item.id];
              return (
                <tr key={item.id}>
                  <td className="w-12 px-3 py-3 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                  <td className="px-5 py-3 font-bold text-slate-800">{item.entity}</td>
                  <td className="px-5 py-3 font-bold">{item.sharePercentage}%</td>
                  <td className="whitespace-nowrap px-5 py-3 font-bold text-ocean-900">{formatRupiah(amountOf(item.sharePercentage))}</td>
                  <td className="px-5 py-3 text-xs">
                    {!month ? (
                      <span className="text-slate-400">-</span>
                    ) : transfer ? (
                      <span className="font-semibold text-emerald-700">
                        Sudah ditransfer {formatRupiah(transfer.amount)} ({new Date(transfer.at).toLocaleDateString('id-ID')})
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-700">Belum ditransfer</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {month && !transfer && (
                        <button type="button" disabled={amountOf(item.sharePercentage) === 0} onClick={() => markTransferred(item)} className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">
                          Tandai ditransfer
                        </button>
                      )}
                      <button type="button" onClick={() => open(item)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#286EF2]">Ubah</button>
                      <button type="button" onClick={() => setRemoving(item)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600">Hapus</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-ocean-200 bg-ocean-50 font-bold text-slate-900">
            <tr>
              <td colSpan={2} className="px-5 py-3">Total</td>
              <td className="px-5 py-3">{totalPercentage}%</td>
              <td className="whitespace-nowrap px-5 py-3">{formatRupiah(amountOf(totalPercentage))}</td>
              <td colSpan={2} className="px-5 py-3 text-xs font-medium text-slate-500">
                {totalPercentage === 100 ? 'Seluruh nilai sudah dialokasikan' : `Belum dialokasikan ${100 - totalPercentage}%`}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <TablePager {...table.pager} />

      <ConfirmDialog
        open={removing !== null}
        title="Hapus Penerima"
        message={removing ? `${removing.entity} (${removing.sharePercentage}%)` : ''}
        confirmLabel="Ya, Hapus"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            save({ ...config, recipients: config.recipients.filter((item) => item.id !== removing.id) }, 'Penerima dihapus.');
          }
          setRemoving(null);
        }}
      />
    </div>
  );
}
