import { useState, type FormEvent } from 'react';
import { Landmark, Settings2, ShieldCheck } from 'lucide-react';
import Alert from '@/components/common/Alert';
import type { ToastFn } from '@/components/common/feedback';
import {
  ACTIVATION_LABEL,
  maskAccountNumber,
  saveOnlineRules,
  submitActivation,
  useOnlineRules,
  useOwnActivation,
} from '@/lib/onlineSales';

type OnlineSalesViewProps = {
  /** Hanya Manajer yang boleh mengisi atau mengganti rekening. */
  canEditBank: boolean;
  destinationName: string;
  onToast: ToastFn;
};

// BACKEND: validity_days hanya boleh salah satu dari nilai ini.
const VALIDITY_OPTIONS = [1, 3, 5, 7];

const card ='rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card';
const field =
  'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-normal text-slate-800 focus:border-[#286EF2] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-50';
const label = 'text-xs font-bold uppercase tracking-wider text-slate-600';
const button = 'w-fit rounded-xl bg-[#286EF2] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700';

function CardTitle({ icon: Icon, title, hint }: { icon: typeof Landmark; title: string; hint: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#286EF2]">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
    </div>
  );
}

export default function OnlineSalesView({ canEditBank, destinationName, onToast }: OnlineSalesViewProps) {
  const activation = useOwnActivation();
  const rules = useOnlineRules();

  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [editingBank, setEditingBank] = useState(false);

  // Nilai lama di luar pilihan dropdown jatuh ke 1 hari.
  const [validityDays, setValidityDays] = useState(
    String(VALIDITY_OPTIONS.includes(rules.validityDays) ? rules.validityDays : 1)
  );
  const [refundable, setRefundable] = useState(rules.refundable);

  const showForm = canEditBank && (!activation || editingBank);

  const handleSubmitBank = (event: FormEvent) => {
    event.preventDefault();
    const number = accountNumber.replace(/[\s-]/g, '');
    if (bankName.trim().length < 2) return onToast('Nama bank wajib diisi.', 'error');
    if (!/^[0-9]{5,20}$/.test(number)) return onToast('Nomor rekening harus 5-20 angka.', 'error');
    if (accountHolder.trim().length < 3) return onToast('Nama pemilik rekening minimal 3 karakter.', 'error');
    if (!proofFileName) return onToast('Unggah bukti buku tabungan.', 'error');

    const saved = submitActivation({
      destinationName: destinationName || 'Destinasi tanpa nama',
      bankName: bankName.trim(),
      accountNumber: number,
      accountHolder: accountHolder.trim(),
      proofFileName,
    });
    if (!saved) return onToast('Gagal menyimpan di browser ini.', 'error');
    setEditingBank(false);
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setProofFileName('');
    onToast('Rekening terkirim, menunggu verifikasi Super Admin.');
  };

  const handleSubmitRules = (event: FormEvent) => {
    event.preventDefault();
    const saved = saveOnlineRules({ validityDays: Number(validityDays), refundable });
    onToast(saved ? 'Aturan tiket online disimpan.' : 'Gagal menyimpan di browser ini.', saved ? 'success' : 'error');
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Penjualan Online</h1>
        <p className="text-sm text-slate-500">
          Pengaturan untuk tiket yang dibeli lewat aplikasi. Penjualan loket tidak terpengaruh.
        </p>
      </div>

      {/* Status aktivasi */}
      {!activation && (
        <Alert tone="warning" title="Penjualan online belum aktif">
          {canEditBank
            ? 'Kirim rekening pencairan di bawah untuk diverifikasi Super Admin.'
            : 'Hanya Manajer yang bisa mengirim rekening pencairan.'}
        </Alert>
      )}
      {activation?.status === 'pending' && (
        <Alert tone="info" title="Menunggu verifikasi">
          Tiket belum bisa dibeli di aplikasi sampai Super Admin menyetujui rekening.
        </Alert>
      )}
      {activation?.status === 'active' && (
        <Alert tone="success" title="Penjualan online aktif">
          Jenis tiket dengan pilihan &quot;Jual online&quot; aktif bisa dibeli di aplikasi.
        </Alert>
      )}
      {activation?.status === 'rejected' && (
        <Alert tone="error" title="Rekening ditolak">
          {activation.rejectionReason || 'Perbaiki data rekening lalu kirim ulang.'}
        </Alert>
      )}

      {/* Rekening pencairan */}
      <section className={card}>
        <CardTitle icon={Landmark} title="Rekening Pencairan" hint="Dana penjualan online dikirim ke rekening ini." />

        {activation && !showForm && (
          <>
            <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {[
                ['Bank', activation.bankName],
                [
                  'Nomor Rekening',
                  canEditBank ? activation.accountNumber : maskAccountNumber(activation.accountNumber),
                ],
                ['Nama Pemilik', activation.accountHolder],
                ['Status', ACTIVATION_LABEL[activation.status]],
              ].map(([term, value]) => (
                <div key={term} className="rounded-2xl bg-slate-50 p-3.5">
                  <dt className="text-xs text-slate-500">{term}</dt>
                  <dd className="mt-0.5 font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
            {canEditBank && (
              <button type="button" onClick={() => setEditingBank(true)} className={`mt-4 ${button}`}>
                Ganti Rekening
              </button>
            )}
          </>
        )}

        {!activation && !canEditBank && (
          <p className="mt-5 text-sm text-slate-400">Belum ada rekening yang dikirim.</p>
        )}

        {showForm && (
          <form onSubmit={handleSubmitBank} noValidate className="mt-5 flex flex-col gap-4">
            {activation && (
              <Alert tone="warning">
                Rekening baru harus diverifikasi ulang. Selama menunggu, penjualan online berhenti.
              </Alert>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={label}>
                Nama Bank
                <input value={bankName} onChange={(e) => setBankName(e.target.value)} className={field} />
              </label>
              <label className={label}>
                Nomor Rekening
                <input
                  value={accountNumber}
                  inputMode="numeric"
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className={field}
                />
              </label>
              <label className={label}>
                Nama Pemilik Rekening
                <input value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} className={field} />
              </label>
              <label className={label}>
                Foto Buku Tabungan
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={(e) => setProofFileName(e.target.files?.[0]?.name ?? '')}
                  className={field}
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">
              Belum ada server: gunakan data contoh, bukan rekening asli. Hanya nama file yang disimpan.
            </p>
            <div className="flex gap-3">
              <button type="submit" className={button}>
                Kirim untuk Verifikasi
              </button>
              {activation && (
                <button
                  type="button"
                  onClick={() => setEditingBank(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Aturan tiket online */}
      <section className={card}>
        <CardTitle icon={Settings2} title="Aturan Tiket Online" hint="Sekali atur, berlaku untuk semua jenis tiket." />
        <form onSubmit={handleSubmitRules} noValidate className="mt-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={label}>
              Masa Berlaku
              <select value={validityDays} onChange={(e) => setValidityDays(e.target.value)} className={field}>
                {VALIDITY_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days} hari
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-slate-500">
                Dihitung dari tanggal kunjungan. 1 = hanya hari itu.
              </span>
            </label>
            <label className={label}>
              Pengembalian Dana
              <select
                value={refundable ? 'yes' : 'no'}
                onChange={(e) => setRefundable(e.target.value === 'yes')}
                className={field}
              >
                <option value="no">Tidak bisa dibatalkan</option>
                <option value="yes">Bisa dibatalkan, dana kembali 100%</option>
              </select>
              <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-slate-500">
                Pengunjung membatalkan lewat aplikasi selama tiket masih aktif.
              </span>
            </label>
          </div>
          <button type="submit" className={button}>
            Simpan Aturan
          </button>
        </form>
        <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          Tiket yang sudah terjual memakai aturan saat dibeli. Tiket loket hanya berlaku pada tanggal kunjungan.
        </p>
      </section>
    </div>
  );
}
