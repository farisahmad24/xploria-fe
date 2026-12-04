import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Alert from '@/components/common/Alert';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import { formatRupiah, toIsoDate } from '@/lib/bookings';
import type { OperationalExpense } from '@/types/roles';

// BACKEND: GET/POST /api/web/v1/management-reports/expenses, DELETE .../{id}.
// Server mengisi pencatat dari sesi login dan memeriksa hak hapus.

const CATEGORIES = [
  'Pemeliharaan Fasilitas',
  'Gaji & Honor Staf',
  'Listrik & Utilitas',
  'Kebersihan & Lingkungan',
  'Promosi & Publikasi',
  'Lain-lain',
];

type Props = {
  expenses: OperationalExpense[];
  onSave: (expenses: OperationalExpense[]) => boolean;
  user: { name: string; email: string };
  /** Manajer boleh menghapus semua catatan. */
  canDeleteAll: boolean;
  onToast: ToastFn;
};

const dayKey = (expense: OperationalExpense) => expense.isoDate ?? expense.date;
const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const total = (list: OperationalExpense[]) => list.reduce((sum, item) => sum + item.amount, 0);

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold normal-case tracking-normal text-slate-800 focus:border-[#286EF2] focus:outline-none';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-500';

export default function ExpensesView({ expenses, onSave, user, canDeleteAll, onToast }: Props) {
  const today = toIsoDate(new Date());
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [removing, setRemoving] = useState<OperationalExpense | null>(null);

  const shown = (filter ? expenses.filter((item) => item.isoDate === filter) : expenses)
    .slice()
    .sort((a, b) => dayKey(b).localeCompare(dayKey(a)) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const table = useTablePager(shown, filter);

  const canDelete = (item: OperationalExpense) =>
    canDeleteAll ||
    (item.recordedByEmail === user.email && !!item.createdAt && toIsoDate(new Date(item.createdAt)) === today);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    const problem = !date || date > today
      ? 'Pilih tanggal yang tidak melewati hari ini.'
      : !Number.isInteger(value) || value <= 0
        ? 'Nominal harus angka lebih dari 0.'
        : description.trim().length < 3
          ? 'Tulis keterangan (minimal 3 karakter).'
          : '';
    setError(problem);
    if (problem) return;
    const saved = onSave([
      {
        id: `exp-${Date.now()}`,
        category,
        description: description.trim(),
        amount: value,
        date: dayLabel(date),
        isoDate: date,
        approvedBy: user.name,
        recordedByEmail: user.email,
        createdAt: new Date().toISOString(),
      },
      ...expenses,
    ]);
    if (!saved) {
      onToast('Gagal menyimpan di browser ini.', 'error');
      return;
    }
    onToast('Pengeluaran operasional dicatat.');
    setAmount('');
    setDescription('');
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Pengeluaran Operasional</h1>
        <p className="text-sm text-slate-500">Catat biaya harian. Datanya masuk ke Laporan Keuangan.</p>
      </div>

      <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className={labelClass}>
            Tanggal
            <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </label>
          <label className={labelClass}>
            Kategori
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Nominal (Rp)
            <input type="number" min="1" inputMode="numeric" placeholder="50000" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </label>
        </div>
        <label className={labelClass}>
          Keterangan
          <input type="text" placeholder="Misal: beli sabun toilet" value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </label>
        {error && <Alert tone="error">{error}</Alert>}
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#286EF2] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600">
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:flex-wrap sm:items-end">
          <label className={labelClass}>
            Lihat tanggal
            <input type="date" max={today} value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputClass} w-48`} />
          </label>
          {filter && (
            <button type="button" onClick={() => setFilter('')} className="pb-3 text-left text-xs font-bold text-[#286EF2] hover:underline">
              Tampilkan semua tanggal
            </button>
          )}
          <div className="sm:ml-auto">
            <TableSize {...table.pager} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-12 px-3 py-4 text-center">No</th>
                <th className="px-5 py-4">Tanggal</th>
                <th className="px-5 py-4">Keterangan</th>
                <th className="px-5 py-4">Kategori</th>
                <th className="px-5 py-4">Dicatat oleh</th>
                <th className="px-5 py-4 text-right">Nominal</th>
                <th className="w-20 px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">Belum ada pengeluaran tercatat.</td>
                </tr>
              )}
              {table.rows.map((item, index) => (
                <tr key={item.id} className="transition-colors hover:bg-slate-50/60">
                  <td className="w-12 px-3 py-4 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-700">{item.date}</td>
                  <td className="px-5 py-4 font-bold text-slate-800">{item.description}</td>
                  <td className="px-5 py-4">
                    <span className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{item.category}</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{item.approvedBy}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-900">{formatRupiah(item.amount)}</td>
                  <td className="w-20 px-5 py-4 text-center">
                    {canDelete(item) ? (
                      <button
                        type="button"
                        onClick={() => setRemoving(item)}
                        aria-label={`Hapus ${item.description}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {shown.length > 0 && (
              <tfoot className="border-t border-slate-200 bg-slate-50 font-bold">
                <tr>
                  <td colSpan={5} className="px-5 py-4 text-slate-700">Total {shown.length} pengeluaran</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right text-rose-700">{formatRupiah(total(shown))}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <TablePager {...table.pager} />
      </div>

      <ConfirmDialog
        open={removing !== null}
        title="Hapus Pengeluaran"
        message={removing ? `${removing.description} · ${formatRupiah(removing.amount)}` : ''}
        confirmLabel="Ya, Hapus"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            const saved = onSave(expenses.filter((item) => item.id !== removing.id));
            onToast(saved ? 'Pengeluaran dihapus.' : 'Gagal menyimpan di browser ini.', saved ? 'success' : 'error');
          }
          setRemoving(null);
        }}
      />
    </div>
  );
}
