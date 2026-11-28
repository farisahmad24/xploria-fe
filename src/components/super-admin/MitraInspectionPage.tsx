import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  FileCheck2,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Power,
  RotateCcw,
  ShieldAlert,
  User,
  XCircle,
} from 'lucide-react';
import type { MitraAccount } from '@/types/superAdmin';
import DocumentPreviewModal from './DocumentPreviewModal';
import RegistrationDetails from './RegistrationDetails';

export interface MitraInspectionPageProps {
  mitra: MitraAccount;
  onBack: () => void;
  onApprove: (mitraId: string, notes?: string) => void;
  onReject: (mitraId: string, reason: string, note?: string) => void;
  onSuspend: (mitraId: string, reason: string) => void;
  onReactivate: (mitraId: string, reason?: string) => void;
}

const QUICK_REJECTION_REASONS = [
  'Foto berkas NIB buram & nomor izin tidak terbaca jelas',
  'Nama pada buku tabungan / rekening tidak sesuai dengan identitas PIC',
  'Dokumen izin operasional / SK Pokdarwis belum dilampirkan lengkap',
  'Nomor Induk Kependudukan (NIK) pada KTP tidak terverifikasi Dukcapil',
  'Kategori objek wisata dan kelengkapan fasilitas belum memenuhi standar keselamatan',
];

const REGISTRATION_REJECTION_REASONS = [
  'Dokumen tidak terbaca jelas',
  'Dokumen wajib belum lengkap atau tidak sesuai',
  'Data KTP tidak sesuai dengan penanggung jawab',
  'Bukti hak kelola lokasi tidak memadai',
  'Link Google Maps tidak sesuai dengan lokasi wisata',
];

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-300',
  ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-300',
  SUSPENDED: 'bg-slate-200 text-slate-700 border-slate-300',
};

/** Halaman pemeriksaan satu mitra. Beri `key={mitra.id}` agar isiannya kembali kosong saat berganti mitra. */
// Gulir sampai tombol konfirmasi ikut terlihat, bukan hanya kolom catatannya.
const revealForm = (field: HTMLTextAreaElement | null) =>
  field?.parentElement?.parentElement?.scrollIntoView({ block: 'end', behavior: 'smooth' });

export function MitraInspectionPage({
  mitra,
  onBack,
  onApprove,
  onReject,
  onSuspend,
  onReactivate,
}: MitraInspectionPageProps) {
  const [activeDocTab, setActiveDocTab] = useState<'ktp' | 'nib' | 'bank'>('ktp');
  const [zoomModalOpen, setZoomModalOpen] = useState(false);

  // 3 Mandatory Compliance Checklists
  const alreadyActive = mitra.status === 'ACTIVE';
  const [checkKtp, setCheckKtp] = useState(alreadyActive);
  const [checkNib, setCheckNib] = useState(alreadyActive);
  const [checkBank, setCheckBank] = useState(alreadyActive);

  const [actionFlow, setActionFlow] = useState<'none' | 'rejecting' | 'suspending'>('none');
  const [selectedQuickReason, setSelectedQuickReason] = useState<string>(
    (mitra.registration ? REGISTRATION_REJECTION_REASONS : QUICK_REJECTION_REASONS)[0]
  );
  const [actionNote, setActionNote] = useState('');

  const isAllChecked = checkKtp && checkNib && checkBank;
  const { documents, registration } = mitra;
  const rejectionReasons = registration ? REGISTRATION_REJECTION_REASONS : QUICK_REJECTION_REASONS;
  const checklist = registration
    ? [
        {
          title: '1. Identitas KTP Sesuai Penanggung Jawab',
          detail: `Nama (${mitra.pic.fullName}) dan NIK (${mitra.pic.nik}) cocok dengan KTP.`,
        },
        {
          title: '2. Dokumen Legalitas Lengkap & Sah',
          detail: 'NIB, NPWP, dan dokumen sesuai jenis pengelola dapat diverifikasi.',
        },
        {
          title: '3. Lokasi & Hak Kelola Sesuai',
          detail: 'Bukti hak kelola sah dan link Google Maps menunjuk lokasi wisata yang benar.',
        },
      ]
    : [
        {
          title: '1. Identitas KTP Sesuai PIC Pendaftar',
          detail: `Nama pada KTP (${mitra.pic.fullName}) dan NIK (${mitra.pic.nik}) cocok 100% tanpa manipulasi data.`,
        },
        {
          title: '2. Dokumen Izin Usaha / SK Pokdarwis Sah & Terbaca Jelas',
          detail: `Berkas legalitas ${documents?.documentType} memuat stempel/tanda tangan sah pejabat berwenang.`,
        },
        {
          title: '3. Rekening Bank Sesuai PIC atau Badan Manajer',
          detail: `Pemilik rekening (${documents?.bankAccountHolder}) di ${documents?.bankName} terhubung langsung dengan calon mitra.`,
        },
      ];
  const checks = [
    [checkKtp, setCheckKtp],
    [checkNib, setCheckNib],
    [checkBank, setCheckBank],
  ] as const;

  const handleApproveClick = () => {
    if (!isAllChecked) return;
    onApprove(mitra.id);
  };

  const handleRejectSubmit = () => {
    const note = actionNote.trim() || 'Dokumen belum memenuhi standar kelayakan dan kepatuhan operasional. Silakan periksa kembali instruksi dan unggah ulang berkas yang valid.';
    onReject(mitra.id, selectedQuickReason, note);
    setActionFlow('none');
    setActionNote('');
  };

  const handleSuspendSubmit = () => {
    const reason = actionNote.trim() || 'Pembekuan akun sementara untuk keperluan audit dan investigasi operasional.';
    onSuspend(mitra.id, reason);
    setActionFlow('none');
    setActionNote('');
  };

  const handleReactivateSubmit = () => {
    onReactivate(mitra.id);
  };

  return (
    <div className="space-y-5 animate-fadeIn text-sm">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke daftar
      </button>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{mitra.destinationName}</h1>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wider ${STATUS_BADGE[mitra.status]}`}>
            {mitra.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          ID Pendaftaran: <span className="font-mono font-bold text-slate-700">{mitra.id}</span> • Daftar: {mitra.registrationDate}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          {/* Status Alert Banner if Rejected or Suspended */}
          {mitra.status === 'REJECTED' && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs space-y-1">
              <div className="flex items-center gap-2 text-rose-700 font-bold">
                <XCircle className="h-4 w-4" />
                <span>Pendaftaran Ini Berstatus Ditolak / Menunggu Perbaikan Berkas</span>
              </div>
              <p className="text-rose-900 font-semibold">{mitra.rejectionReason}</p>
              <p className="text-slate-600 mt-1 italic">Catatan: "{mitra.rejectionNote}"</p>
            </div>
          )}

          {mitra.status === 'SUSPENDED' && (
            <div className="rounded-2xl bg-slate-100 border border-slate-300 p-4 text-xs space-y-1">
              <div className="flex items-center gap-2 text-slate-800 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>Akun Mitra Sedang Dibekukan (Suspended)</span>
              </div>
              <p className="text-slate-700 font-semibold">Alasan: {mitra.suspensionReason}</p>
            </div>
          )}

          {/* Section 1: Profil Destinasi & PIC */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#286EF2]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Profil Destinasi Wisata</h3>
              </div>
              <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[10px] font-bold text-[#286EF2]">
                {mitra.category}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Lokasi & Alamat</span>
                <p className="font-semibold text-slate-800 mt-0.5 flex items-start gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{mitra.address}, {mitra.city}, {mitra.province}</span>
                </p>
              </div>
              {mitra.coordinates && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Titik Koordinat Peta</span>
                  <p className="font-mono font-semibold text-slate-800 mt-0.5">{mitra.coordinates}</p>
                </div>
              )}
              {mitra.description && (
                <div className="sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Deskripsi Wisata</span>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">{mitra.description}</p>
                </div>
              )}
            </div>

            {/* Sub-Section: PIC Identitas */}
            <div className="pt-3 border-t border-slate-200/60">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-emerald-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Penanggung Jawab (PIC)</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Nama Lengkap PIC</span>
                  <p className="font-bold text-slate-900 mt-0.5">{mitra.pic.fullName}</p>
                  <p className="text-[11px] text-slate-500">{mitra.pic.position}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">NIK (Nomor Induk Kependudukan)</span>
                  <p className="font-mono font-bold text-slate-800 mt-0.5">{mitra.pic.nik}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Kontak Email PIC</span>
                  <a
                    href={`mailto:${mitra.pic.email}`}
                    className="font-medium text-[#286EF2] hover:underline mt-0.5 flex items-center gap-1"
                  >
                    <Mail className="h-3 w-3" />
                    <span>{mitra.pic.email}</span>
                  </a>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">WhatsApp / Telepon</span>
                  <a
                    href={`https://wa.me/${mitra.pic.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-emerald-700 hover:underline mt-0.5 flex items-center gap-1"
                  >
                    <Phone className="h-3 w-3" />
                    <span>{mitra.pic.whatsapp}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Pratinjau Dokumen Legalitas */}
          {registration && <RegistrationDetails registration={registration} />}
          {documents && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#286EF2]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Pratinjau Dokumen Legalitas & Rekening
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#286EF2] hover:underline"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Perbesar Dokumen</span>
              </button>
            </div>

            {/* Document Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setActiveDocTab('ktp')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${activeDocTab === 'ktp'
                    ? 'bg-[#286EF2] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>1. KTP PIC</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </button>
              <button
                type="button"
                onClick={() => setActiveDocTab('nib')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${activeDocTab === 'nib'
                    ? 'bg-[#286EF2] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>2. Izin NIB / SK</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </button>
              <button
                type="button"
                onClick={() => setActiveDocTab('bank')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${activeDocTab === 'bank'
                    ? 'bg-[#286EF2] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>3. Rekening Pencairan</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </button>
            </div>

            {/* Document Card Preview */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group">
              <img
                src={
                  activeDocTab === 'ktp'
                    ? documents.ktpUrl
                    : activeDocTab === 'nib'
                      ? documents.nibUrl
                      : documents.bankBookUrl
                }
                alt="Document Preview"
                className="w-full h-56 object-cover object-center opacity-90 transition group-hover:opacity-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-blue-200 block">
                      {activeDocTab === 'ktp'
                        ? 'Kartu Tanda Penduduk'
                        : activeDocTab === 'nib'
                          ? documents.documentType
                          : 'Rekening Bank Resmi'}
                    </span>
                    <span className="font-bold text-sm">
                      {activeDocTab === 'ktp'
                        ? `NIK: ${documents.ktpNumber}`
                        : activeDocTab === 'nib'
                          ? `No. Izin: ${documents.nibNumber}`
                          : `${documents.bankName} - ${documents.bankAccountNumber}`}
                    </span>
                    <p className="text-xs text-slate-300">
                      Pemilik: {activeDocTab === 'bank' ? documents.bankAccountHolder : mitra.pic.fullName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomModalOpen(true)}
                    className="rounded-xl bg-white/20 backdrop-blur-md px-3 py-2 text-xs font-bold hover:bg-white/30 transition flex items-center gap-1.5"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Periksa</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}
        </div>

        <div className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
          {/* Section 3: Checklist Kepatuhan Wajib (3 Poin) */}
          <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#286EF2]" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Checklist Kepatuhan Verifikasi (Wajib 3 Poin)
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#286EF2]">
                {[checkKtp, checkNib, checkBank].filter(Boolean).length}/3 Terpenuhi
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Super Admin wajib memastikan ketiga syarat validitas berikut telah terverifikasi sebelum menyetujui aktivasi akun:
            </p>

            <div className="space-y-2.5 pt-1">
              {checklist.map((item, index) => {
                const [checked, setChecked] = checks[index];
                return (
                  <label
                    key={item.title}
                    className="flex items-start gap-3 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-[#286EF2] transition select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#286EF2] focus:ring-[#286EF2]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 block">{item.title}</span>
                      <span className="text-[11px] text-slate-500 block">{item.detail}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            {mitra.status === 'PENDING' && (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setActionFlow(actionFlow === 'rejecting' ? 'none' : 'rejecting')}
                  className="w-full rounded-xl border border-rose-300 bg-white px-5 py-3 text-xs font-bold text-rose-600 hover:bg-rose-50 transition"
                >
                  Tolak Pendaftaran
                </button>

                <button
                  type="button"
                  onClick={handleApproveClick}
                  disabled={!isAllChecked}
                  className={`w-full rounded-xl py-3 px-4 text-xs font-bold text-white transition-all shadow-md flex items-center justify-center gap-2 ${isAllChecked
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {isAllChecked ? 'Setujui & Aktifkan Akun Mitra' : 'Centang 3 Syarat Kepatuhan di Atas'}
                  </span>
                </button>
              </div>
            )}

            {mitra.status === 'ACTIVE' && (
              <div className="flex flex-col gap-3">
                <div className="text-xs text-slate-500">
                  Status: <span className="font-bold text-emerald-700">Mitra Aktif Beroperasi</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionFlow(actionFlow === 'suspending' ? 'none' : 'suspending')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition flex items-center gap-1.5"
                >
                  <Power className="h-3.5 w-3.5 text-amber-600" />
                  <span>Bekukan Akun (Suspend)</span>
                </button>
              </div>
            )}

            {mitra.status === 'SUSPENDED' && (
              <div className="flex flex-col gap-3">
                <div className="text-xs text-slate-500">
                  Status: <span className="font-bold text-slate-700">Akun Dibekukan</span>
                </div>
                <button
                  type="button"
                  onClick={handleReactivateSubmit}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition flex items-center gap-1.5 shadow"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Pulihkan & Aktifkan Kembali</span>
                </button>
              </div>
            )}

            {mitra.status === 'REJECTED' && (
              <div className="flex flex-col gap-3">
                <div className="text-xs text-slate-500">
                  Pendaftaran ditolak pada {mitra.reviewedAt || 'hari sebelumnya'}.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCheckKtp(true);
                    setCheckNib(true);
                    setCheckBank(true);
                    onApprove(mitra.id);
                  }}
                  className="rounded-xl bg-[#286EF2] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-600 transition flex items-center gap-1.5 shadow"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Verifikasi Ulang & Aktifkan</span>
                </button>
              </div>
            )}
          </div>

          {actionFlow === 'rejecting' && (
            <div className="space-y-4 rounded-2xl border border-rose-200 bg-white p-4">
              <h3 className="text-sm font-black text-slate-900">Tolak Pendaftaran Mitra</h3>
              <div className="rounded-2xl bg-rose-50/70 p-3.5 border border-rose-200/80 text-xs text-rose-800">
                <p className="font-semibold leading-relaxed">
                  Status mitra akan diubah menjadi <strong className="font-black text-rose-900">REJECTED</strong>. Berkas akan dikembalikan ke calon mitra untuk diperbaiki dan dilengkapi.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Alasan Penolakan:
                </label>
                <select
                  value={selectedQuickReason}
                  onChange={(e) => setSelectedQuickReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {rejectionReasons.map((r, i) => (
                    <option key={i} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Catatan Tambahan untuk PIC Mitra (Opsional):
                </label>
                <textarea
                  autoFocus
                  ref={revealForm}
                  rows={3}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="Misal: Foto KTP mohon diunggah ulang tanpa pantulan cahaya..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActionFlow('none')}
                  className="flex-1 rounded-xl px-2 border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleRejectSubmit}
                  className="flex-1 rounded-xl px-2 bg-rose-600 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/30 hover:bg-rose-700 transition"
                >
                  Konfirmasi Tolak Pendaftaran
                </button>
              </div>
            </div>
          )}

          {actionFlow === 'suspending' && (
            <div className="space-y-4 rounded-2xl border border-slate-300 bg-white p-4">
              <h3 className="text-sm font-black text-slate-900">Bekukan Akun Mitra (Suspend)</h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Alasan Pembekuan Akun:
                </label>
                <textarea
                  autoFocus
                  ref={revealForm}
                  rows={3}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="Misal: Investigasi selisih rekonsiliasi kasir / kendala scanner QR..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActionFlow('none')}
                  className="flex-1 rounded-xl px-2 border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSuspendSubmit}
                  className="flex-1 rounded-xl px-2 bg-slate-800 py-2.5 text-xs font-bold text-white shadow hover:bg-slate-900 transition"
                >
                  Konfirmasi Bekukan Akun
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Perbesar gambar dokumen (hanya data contoh) */}
      <DocumentPreviewModal
        isOpen={zoomModalOpen && !!documents}
        onClose={() => setZoomModalOpen(false)}
        mitra={mitra}
        activeDocType={activeDocTab}
      />
    </div>
  );
}

export default MitraInspectionPage;
