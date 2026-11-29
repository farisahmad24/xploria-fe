import ConfirmDialog from '@/components/common/ConfirmDialog';
import { formatNumber, formatRupiah } from '@/lib/bookings';
import type { Booking } from '@/types/ticket';

type CloseOrderConfirmModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  bookings: Booking[];
  cashierName: string;
};

export default function CloseOrderConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  bookings,
  cashierName,
}: CloseOrderConfirmModalProps) {
  const totalRevenue = bookings.reduce((sum, b) => sum + b.total, 0);
  const totalTickets = bookings.reduce(
    (sum, b) => sum + b.items.reduce((s, it) => s + it.quantity, 0),
    0
  );

  return (
    <ConfirmDialog
      open={isOpen}
      title="Konfirmasi Close Order"
      message={
        <>
          Menutup order akan <strong>mengunci sesi transaksi kasir</strong>. Tidak ada transaksi baru
          sampai Anda membuka sesi kasir baru.
        </>
      }
      confirmLabel="Ya, Close Order"
      onConfirm={onConfirm}
      onCancel={onClose}
    >
      <dl className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs">
        {[
          ['Petugas Kasir', cashierName],
          ['Total Transaksi Sesi Ini', `${bookings.length} Transaksi`],
          ['Total Tiket Terjual', `${formatNumber(totalTickets)} Lembar`],
          ['Total Penerimaan Kas', formatRupiah(totalRevenue)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-bold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </ConfirmDialog>
  );
}
