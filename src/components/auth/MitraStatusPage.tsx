import { ArrowLeft, Ban, CheckCircle2, Clock, XCircle } from 'lucide-react';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';
import { OPERATOR_TYPES, findRegistrationByEmail, getReview } from '@/lib/mitraRegistration';

type Props = {
  email: string;
  onBackToLogin: () => void;
  onResubmit: () => void;
};

const STATUS_VIEW = {
  PENDING: {
    icon: Clock,
    badge: 'Menunggu Validasi',
    tone: 'bg-amber-100 text-amber-800',
    title: 'Pengajuan Anda sudah diterima',
    text: 'Super Admin Xploria akan memeriksa data dan dokumen Anda. Dasbor pengelola baru bisa diakses setelah pengajuan disetujui.',
  },
  ACTIVE: {
    icon: CheckCircle2,
    badge: 'Disetujui',
    tone: 'bg-emerald-100 text-emerald-800',
    title: 'Pengajuan Anda disetujui',
    text: 'Silakan masuk dengan email dan password Anda untuk membuka dasbor pengelola.',
  },
  REJECTED: {
    icon: XCircle,
    badge: 'Ditolak',
    tone: 'bg-rose-100 text-rose-800',
    title: 'Pengajuan Anda belum disetujui',
    text: 'Periksa alasan di bawah, lalu kirim pengajuan baru dengan data yang sudah diperbaiki.',
  },
  SUSPENDED: {
    icon: Ban,
    badge: 'Dibekukan',
    tone: 'bg-slate-200 text-slate-700',
    title: 'Akun Anda sedang dibekukan',
    text: 'Akses dasbor ditangguhkan sementara oleh Super Admin Xploria.',
  },
};

export default function MitraStatusPage({ email, onBackToLogin, onResubmit }: Props) {
  const registration = findRegistrationByEmail(email);
  const review = registration ? getReview(registration) : null;
  const view = STATUS_VIEW[review?.status ?? 'PENDING'];
  const StatusIcon = view.icon;
  const reason = review?.status === 'REJECTED' ? review.rejectionReason : review?.status === 'SUSPENDED' ? review.suspensionReason : undefined;

  const rows = registration
    ? [
        ['Nomor pengajuan', registration.id],
        [
          'Tanggal kirim',
          new Date(registration.submittedAt).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }),
        ],
        ['Tempat wisata', registration.destinationName],
        ['Jenis pengelola', OPERATOR_TYPES[registration.operatorType].label],
        ['Penanggung jawab', registration.fullName],
        ['Email', registration.email],
        ['Dokumen terlampir', `${Object.keys(registration.documents).length} dokumen, ${registration.photos.length} foto`],
      ]
    : [];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EBF0F8] px-4 py-8 font-sans">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl shadow-blue-900/5 sm:p-8">
        <img src={logoHorizontal} alt="Xploria" className="h-8 w-auto" />

        {registration ? (
          <>
            <span className={`mt-6 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${view.tone}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              {view.badge}
            </span>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900">{view.title}</h1>
            <p className="mt-1 text-sm text-slate-500">{view.text}</p>

            {reason && (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm">
                <p className="font-bold text-rose-800">{reason}</p>
                {review?.status === 'REJECTED' && review.rejectionNote && (
                  <p className="mt-1 text-slate-600">{review.rejectionNote}</p>
                )}
              </div>
            )}

            <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
              {rows.map(([term, detail]) => (
                <div key={term} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="shrink-0 text-slate-500">{term}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold text-slate-800">{detail}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-slate-400">
              Untuk melihat status lagi, masuk dengan email dan password yang Anda daftarkan.
            </p>
          </>
        ) : (
          <p className="mt-6 text-sm text-slate-600">Data pengajuan untuk {email} tidak ditemukan.</p>
        )}

        {review?.status === 'REJECTED' && (
          <button
            type="button"
            onClick={onResubmit}
            className="mt-6 w-full rounded-full border border-[#286EF2] px-6 py-3 text-sm font-bold text-[#286EF2] hover:bg-blue-50"
          >
            Ajukan ulang
          </button>
        )}

        <button
          type="button"
          onClick={onBackToLogin}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#286EF2] px-6 py-3 text-sm font-bold text-white hover:bg-[#1a5adb]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke halaman masuk
        </button>
      </div>
    </div>
  );
}
