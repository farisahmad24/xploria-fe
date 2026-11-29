import { useState } from 'react';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { ToastFn } from '@/components/common/feedback';
import {
  ACTIVATION_LABEL,
  reviewActivation,
  useActivations,
  type ActivationStatus,
  type OnlineActivation,
} from '@/lib/onlineSales';

const badge: Record<ActivationStatus, string> = {
  pending: 'bg-amber-50 text-amber-700',
  active: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-rose-50 text-rose-700',
};

const order: Record<ActivationStatus, number> = { pending: 0, rejected: 1, active: 2 };

export default function OnlineActivationsView({ onToast }: { onToast: ToastFn }) {
  const activations = Object.values(useActivations()).sort((a, b) => order[a.status] - order[b.status]);
  const [decision, setDecision] = useState<{ item: OnlineActivation; status: 'active' | 'rejected' } | null>(null);
  const [reason, setReason] = useState('');

  const close = () => {
    setDecision(null);
    setReason('');
  };

  const confirm = () => {
    if (!decision) return;
    if (decision.status === 'rejected' && reason.trim().length < 5) {
      onToast('Tulis alasan penolakan (minimal 5 karakter).', 'error');
      return;
    }
    const saved = reviewActivation(decision.item, decision.status, reason.trim());
    onToast(
      saved
        ? `${decision.item.destinationName}: ${decision.status === 'active' ? 'disetujui' : 'ditolak'}.`
        : 'Gagal menyimpan di browser ini.',
      saved ? 'success' : 'error'
    );
    close();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Aktivasi Penjualan Online</h1>
        <p className="text-sm text-slate-500">
          Cocokkan rekening dengan bukti buku tabungan sebelum menyetujui.
        </p>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-card">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              {['Destinasi', 'Rekening', 'Bukti', 'Diajukan', 'Status', 'Aksi'].map((title) => (
                <th key={title} className="px-5 py-4">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activations.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                  Belum ada pengajuan.
                </td>
              </tr>
            )}
            {activations.map((item) => (
              <tr key={item.accountId}>
                <td className="px-5 py-4 font-bold text-slate-900">{item.destinationName}</td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">
                    {item.bankName} &bull; {item.accountNumber}
                  </p>
                  <p className="text-xs">a.n. {item.accountHolder}</p>
                </td>
                <td className="break-all px-5 py-4 text-xs">{item.proofFileName}</td>
                <td className="px-5 py-4 text-xs">{new Date(item.submittedAt).toLocaleDateString('id-ID')}</td>
                <td className="px-5 py-4">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${badge[item.status]}`}>
                    {ACTIVATION_LABEL[item.status]}
                  </span>
                </td>
                <td className="px-5 py-4">
                  {item.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDecision({ item, status: 'active' })}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision({ item, status: 'rejected' })}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                      >
                        Tolak
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={decision !== null}
        title={decision?.status === 'active' ? 'Setujui Aktivasi' : 'Tolak Aktivasi'}
        message={decision?.item.destinationName ?? ''}
        confirmLabel={decision?.status === 'active' ? 'Ya, Setujui' : 'Ya, Tolak'}
        tone={decision?.status === 'active' ? 'info' : 'error'}
        onConfirm={confirm}
        onCancel={close}
      >
        {decision?.status === 'rejected' && (
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Alasan penolakan"
            aria-label="Alasan penolakan"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#286EF2] focus:outline-none"
          />
        )}
      </ConfirmDialog>
    </div>
  );
}
