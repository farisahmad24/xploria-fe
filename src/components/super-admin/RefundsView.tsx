import { useState } from 'react';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import { formatRupiah } from '@/lib/bookings';
import { completeRefundManually, retryRefund, useRefunds, type Refund } from '@/lib/refunds';

const STATUS: Record<Refund['status'], [string, string]> = {
  failed: ['Perlu ditransfer', 'bg-amber-50 text-amber-700'],
  processing: ['Diproses', 'bg-blue-50 text-blue-700'],
  success: ['Berhasil', 'bg-emerald-50 text-emerald-700'],
};

const ORDER: Record<Refund['status'], number> = { failed: 0, processing: 1, success: 2 };

export default function RefundsView({ adminName, onToast }: { adminName: string; onToast: ToastFn }) {
  const refunds = [...useRefunds()].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || b.requestedAt.localeCompare(a.requestedAt)
  );
  const table = useTablePager(refunds);
  const [target, setTarget] = useState<Refund | null>(null);
  const [note, setNote] = useState('');

  const close = () => {
    setTarget(null);
    setNote('');
  };

  const confirm = () => {
    if (!target) return;
    if (note.trim().length < 5) {
      onToast('Tulis catatan transfer, misal nomor referensi (minimal 5 karakter).', 'error');
      return;
    }
    const saved = completeRefundManually(target.id, note.trim(), adminName);
    onToast(saved ? `Refund ${target.bookingCode} ditandai selesai.` : 'Gagal menyimpan di browser ini.', saved ? 'success' : 'error');
    close();
  };

  const retry = (item: Refund) => {
    const result = retryRefund(item.id);
    if (result === 'success') onToast(`Refund ${item.bookingCode} berhasil dikembalikan otomatis.`);
    else if (result === 'failed') onToast(`Masih gagal: ${item.failedReason}. Transfer manual.`, 'warning');
    else onToast('Gagal menyimpan di browser ini.', 'error');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Pengembalian Dana</h1>
          <p className="text-sm text-slate-500">
            Dana dikembalikan otomatis. Transfer manual hanya jika otomatis gagal. Data di sini masih contoh.
          </p>
        </div>
        <TableSize {...table.pager} />
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-12 px-3 py-4 text-center">No</th>
                {['Pesanan', 'Pembeli', 'Jumlah', 'Cara', 'Status', 'Aksi'].map((title) => (
                  <th key={title} className="px-5 py-4">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.rows.map((item, index) => {
                const [label, tone] = STATUS[item.status];
                return (
                  <tr key={item.id}>
                    <td className="w-12 px-3 py-4 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{item.bookingCode}</p>
                      <p className="text-xs">{item.destinationName}</p>
                      <p className="text-xs text-slate-400">{new Date(item.requestedAt).toLocaleDateString('id-ID')}</p>
                    </td>
                    <td className="px-5 py-4">
                      {item.buyerName}
                      <p className="text-xs text-slate-400">{item.paymentMethod}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-900">{formatRupiah(item.amount)}</td>
                    <td className="px-5 py-4 font-semibold">{item.method === 'otomatis' ? 'Otomatis' : 'Manual'}</td>
                    <td className="px-5 py-4">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>
                      {item.status === 'failed' && <p className="mt-1 max-w-xs text-xs text-slate-500">{item.failedReason}</p>}
                      {item.transferNote && (
                        <p className="mt-1 text-xs text-slate-400">
                          {item.transferNote} · {item.resolvedBy}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {item.status === 'failed' ? (
                        <div className="flex flex-col items-start gap-1.5">
                          <button type="button" onClick={() => retry(item)} className="whitespace-nowrap rounded-lg border border-[#286EF2]/40 px-3 py-1.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50">
                            Coba otomatis lagi
                          </button>
                          <button type="button" onClick={() => setTarget(item)} className="whitespace-nowrap rounded-lg bg-[#286EF2] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-600">
                            Tandai sudah ditransfer
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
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
        open={target !== null}
        title="Tandai Sudah Ditransfer"
        message={target ? `${target.bookingCode} · ${formatRupiah(target.amount)} untuk ${target.buyerName}` : ''}
        confirmLabel="Ya, Sudah"
        tone="info"
        onConfirm={confirm}
        onCancel={close}
      >
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan transfer, misal nomor referensi"
          aria-label="Catatan transfer"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#286EF2] focus:outline-none"
        />
      </ConfirmDialog>
    </div>
  );
}
