import { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Compass,
  FileCheck,
  Image as ImageIcon,
  ImageOff,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Sparkles,
  Star,
  Tag,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Users,
} from 'lucide-react';
import Alert from '@/components/common/Alert';
import type { ToastFn } from '@/components/common/feedback';
import HoursEditor from '@/components/places/HoursEditor';
import OfficialCard from '@/components/destination/OfficialCard';
import ChangeRequestForm from '@/components/destination/ChangeRequestForm';
import { VISIT_MINUTES, defaultHours, hoursError } from '@/lib/places';
import type { ChangeRequest, OfficialData, Place } from '@/types/place';
import type { DestinationInfo } from '@/types/roles';
import { formatRupiah } from '@/lib/bookings';

type DestinationProfileViewProps = {
  initialData: DestinationInfo;
  onSave: (data: DestinationInfo) => boolean;
  // Dihitung dari ulasan dan jenis tiket, tidak diisi manual.
  rating: number;
  totalReviews: number;
  lowestTicketPrice: number;
  /** Data tempat bersama. null jika akun belum terhubung ke tempat. */
  place: Place | null;
  /** Pengajuan perubahan terakhir untuk tempat ini. */
  change: ChangeRequest | null;
  canRequestChange: boolean;
  onSaveVisitInfo: (info: Pick<Place, 'hours' | 'visitMinutes' | 'temporarilyClosed'>) => boolean;
  onRequestChange: (after: OfficialData, reason: string) => boolean;
  onToast: ToastFn;
};

export default function DestinationProfileView({
  initialData,
  rating,
  totalReviews,
  lowestTicketPrice,
  onSave,
  place,
  change,
  canRequestChange,
  onSaveVisitInfo,
  onRequestChange,
  onToast,
}: DestinationProfileViewProps) {
  const [data, setData] = useState<DestinationInfo>(initialData);
  const lowestPrice = Number.isFinite(lowestTicketPrice) ? lowestTicketPrice : 0;

  const [newImage, setNewImage] = useState('');
  const [newFacility, setNewFacility] = useState('');
  const [newRule, setNewRule] = useState('');
  const [brokenImages, setBrokenImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [hours, setHours] = useState(place?.hours ?? null);
  const [visitMinutes, setVisitMinutes] = useState(
    place?.visitMinutes ?? VISIT_MINUTES['Pantai & Bahari']
  );
  const [temporarilyClosed, setTemporarilyClosed] = useState(place?.temporarilyClosed ?? false);

  const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB per file

  // Foto, fasilitas, dan aturan baru tersimpan setelah form disimpan.
  const notifyDraft = (message: string) => onToast(`${message} Klik simpan untuk menerapkan.`);

  const handleAddImage = () => {
    const url = newImage.trim();
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
    } catch {
      onToast('URL gambar tidak valid. Gunakan tautan yang diawali https://', 'error');
      return;
    }
    setData((prev) => ({ ...prev, images: [...(prev.images || []), url] }));
    setNewImage('');
    notifyDraft('Gambar ditambahkan.');
  };

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // allow picking the same file again later
    if (files.length === 0) return;

    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length !== files.length) {
      onToast('Beberapa file dilewati karena bukan format gambar.', 'warning');
    }
    const tooLarge = imageFiles.filter((f) => f.size > MAX_IMAGE_SIZE);
    if (tooLarge.length > 0) {
      onToast(`${tooLarge.length} gambar dilewati karena ukurannya lebih dari 5 MB.`, 'warning');
    }
    const validFiles = imageFiles.filter((f) => f.size <= MAX_IMAGE_SIZE);
    if (validFiles.length === 0) return;

    setUploading(true);
    try {
      const dataUrls = await Promise.all(validFiles.map(readFileAsDataUrl));
      setData((prev) => ({ ...prev, images: [...(prev.images || []), ...dataUrls] }));
      onToast(`${dataUrls.length} gambar berhasil ditambahkan.`);
    } catch {
      onToast('Gagal membaca file gambar. Coba lagi.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setData((prev) => ({
      ...prev,
      images: (prev.images || []).filter((_, i) => i !== index),
    }));
    notifyDraft('Gambar dihapus.');
  };

  const handleAddFacility = () => {
    if (!newFacility.trim()) return;
    setData((prev) => ({ ...prev, facilities: [...prev.facilities, newFacility.trim()] }));
    setNewFacility('');
    notifyDraft('Fasilitas ditambahkan.');
  };

  const handleRemoveFacility = (index: number) => {
    setData((prev) => ({ ...prev, facilities: prev.facilities.filter((_, i) => i !== index) }));
    notifyDraft('Fasilitas dihapus.');
  };

  const handleAddRule = () => {
    if (!newRule.trim()) return;
    setData((prev) => ({ ...prev, rules: [...prev.rules, newRule.trim()] }));
    setNewRule('');
    notifyDraft('Aturan ditambahkan.');
  };

  const handleRemoveRule = (index: number) => {
    setData((prev) => ({ ...prev, rules: prev.rules.filter((_, i) => i !== index) }));
    notifyDraft('Aturan dihapus.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (place) {
      const problem = hours ? hoursError(hours) : null;
      if (problem) {
        onToast(problem, 'error');
        return;
      }
      if (!onSaveVisitInfo({ hours, visitMinutes, temporarilyClosed })) {
        onToast('Gagal menyimpan di browser ini.', 'error');
        return;
      }
    }
    if (!onSave({ ...data, rating, totalReviews, lowestTicketPrice: lowestPrice })) {
      onToast('Gagal menyimpan di browser ini.', 'error');
      return;
    }
    onToast('Seluruh Data Informasi Wisata berhasil diperbarui!');
  };

  if (requesting && place) {
    return (
      <ChangeRequestForm
        place={place}
        onBack={() => setRequesting(false)}
        onSubmit={(after, reason) => {
          const sent = onRequestChange(after, reason);
          onToast(
            sent ? 'Pengajuan dikirim. Menunggu persetujuan Super Admin.' : 'Pengajuan gagal dikirim.',
            sent ? 'success' : 'error'
          );
          if (sent) setRequesting(false);
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-fadeIn">
      {/* Header Halaman & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#286EF2] uppercase tracking-wider mb-1">
           
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight sm:text-3xl">
            Kelola Profil &amp; Informasi Wisata
          </h1>
          <p className="text-sm text-slate-500">
            Perbarui data lengkap destinasi wisata mulai dari foto, deskripsi, operasional, himbauan, fasilitas, hingga prediksi kepadatan.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#286EF2] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-600 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Save className="h-4 w-4" />
          <span>Simpan Perubahan</span>
        </button>
      </div>

      {place ? (
        <OfficialCard
          place={place}
          change={change}
          canRequestChange={canRequestChange}
          onRequest={() => {
            setRequesting(true);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
        <Alert tone="warning">Akun ini belum terhubung ke tempat wisata, jadi data resmi belum bisa ditampilkan.</Alert>
      )}

      {/* ── 1. GAMBAR WISATA (BISA LEBIH DARI 1) ── */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#286EF2]">
              <ImageIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">1. Gambar Objek Wisata (Bisa Lebih dari 1)</h2>
              <p className="text-xs text-slate-500">Koleksi foto panorama, wahana, dan fasilitas destinasi wisata.</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#286EF2] bg-blue-50 px-3 py-1 rounded-full w-fit">
            {(data.images || []).length} Foto Terdaftar
          </span>
        </div>

        {/* Gallery Thumbnails Grid */}
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(data.images || []).map((imgUrl, idx) => {
            const isBroken = brokenImages.includes(imgUrl);
            return (
            <div key={idx} className="group relative aspect-video rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-xs">
              {isBroken ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center text-slate-400">
                  <ImageOff className="h-6 w-6" />
                  <span className="text-[11px] font-semibold">Gambar gagal dimuat</span>
                  <span className="line-clamp-1 text-[10px] text-slate-400">{imgUrl}</span>
                </div>
              ) : (
                <img
                  src={imgUrl}
                  alt={`Wisata foto ${idx + 1}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  onError={() => setBrokenImages((prev) => (prev.includes(imgUrl) ? prev : [...prev, imgUrl]))}
                />
              )}
              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <span className="text-[10px] font-bold text-white bg-black/50 px-2 py-0.5 rounded-md">
                  Foto #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="rounded-full bg-rose-600 p-1.5 text-white shadow-md hover:bg-rose-700 transition"
                  title="Hapus foto ini"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>

        {/* Input Tambah Gambar Baru: dari URL atau upload dari perangkat */}
        <div className="mt-4 flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddImage();
                }
              }}
              placeholder="Tempel tautan URL gambar baru (https://...)"
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-[#286EF2] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={handleAddImage}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah dari Link</span>
            </button>
          </div>

          <label
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#286EF2] bg-blue-50/50 px-5 py-2.5 text-xs font-bold text-[#286EF2] transition hover:bg-blue-50 ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          >
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Memproses gambar...' : 'Upload Foto dari Perangkat (JPG, PNG, WEBP, maks. 5 MB)'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadImages}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kolom Utama (Parameter 2 - 6 & 8) */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Card: Informasi Pokok Wisata */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <Compass className="h-5 w-5 text-[#286EF2]" />
              <h2 className="text-base font-bold text-slate-900">Informasi Pokok Destinasi</h2>
            </div>

            {/* Slogan. Nama (2) dan lokasi (3) ada di kartu Data Resmi. */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Slogan / Tagline Destinasi
              </label>
              <input
                type="text"
                required
                value={data.tagline}
                onChange={(e) => setData({ ...data, tagline: e.target.value })}
                placeholder="Pesona Bahari Tropis & Wisata Keluarga"
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800 focus:border-[#286EF2] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* 4. Jam Operasional per hari, lama kunjungan, tutup sementara */}
            {place && (
              <div className="space-y-3">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-4 w-4 text-slate-400" />
                  4. Jam Operasional (WIB)
                </span>
                {hours ? (
                  <HoursEditor value={hours} onChange={setHours} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setHours(defaultHours())}
                    className="rounded-xl border border-dashed border-[#286EF2]/50 px-4 py-2.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50"
                  >
                    Isi jam buka per hari
                  </button>
                )}
                <div className="flex flex-wrap items-end gap-4">
                  <label className="text-xs font-bold text-slate-600">
                    Lama kunjungan (menit)
                    <input
                      type="number"
                      min={15}
                      step={15}
                      required
                      value={visitMinutes}
                      onChange={(e) => setVisitMinutes(Number(e.target.value))}
                      className="mt-1 block w-36 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={temporarilyClosed}
                      onChange={(e) => setTemporarilyClosed(e.target.checked)}
                      className="h-4 w-4 accent-[#286EF2]"
                    />
                    Tutup sementara
                  </label>
                </div>
              </div>
            )}

            {/* 5. Deskripsi */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                5. Deskripsi Lengkap Wisata
              </label>
              <textarea
                rows={4}
                required
                value={data.description}
                onChange={(e) => setData({ ...data, description: e.target.value })}
                placeholder="Tuliskan deskripsi daya tarik, sejarah, dan keindahan tempat wisata..."
                className="mt-1 w-full rounded-xl border border-slate-200 p-4 text-sm leading-relaxed text-slate-800 focus:border-[#286EF2] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* 6. Himbauan / Informasi Penting (Jika Ada) */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>6. Himbauan / Informasi Penting (Jika Ada)</span>
              </label>
              <textarea
                rows={2}
                value={data.importantNotice || ''}
                onChange={(e) => setData({ ...data, importantNotice: e.target.value })}
                placeholder="Contoh: Pengunjung wajib mengenakan pelampung saat berenang di pantai, dilarang merusak terumbu karang..."
                className="mt-2 w-full rounded-xl border border-amber-300 bg-white p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            {/* 8. Kontak Manajer */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#286EF2]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">8. Kontak Manajer</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Telepon / WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={data.contactPhone}
                    onChange={(e) => setData({ ...data, contactPhone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Email Resmi</label>
                  <input
                    type="email"
                    required
                    value={data.contactEmail}
                    onChange={(e) => setData({ ...data, contactEmail: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Nama PIC / Manajer</label>
                  <input
                    type="text"
                    value={data.managerContact || ''}
                    onChange={(e) => setData({ ...data, managerContact: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card: Analitik & Rekomendasi (Parameter 9, 10, 11, 12) */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900">Analisis Kunjungan &amp; Rekomendasi</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 9. Pilihan Tiket (Harga Terendah / Penawaran Terbaik) */}
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#286EF2]">
                  <Tag className="h-3.5 w-3.5" />
                  <span>9. Pilihan Tiket Terendah &amp; Penawaran</span>
                </div>
                <div className="mt-2 space-y-2">
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Harga Tiket Terendah (Rp)</label>
                    <input
                      type="number"
                      value={lowestPrice}
                      readOnly
                      className="mt-0.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-[#286EF2] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Keterangan Penawaran Terbaik</label>
                    <input
                      type="text"
                      value={data.bestOffer || ''}
                      onChange={(e) => setData({ ...data, bestOffer: e.target.value })}
                      className="mt-0.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 10. Rating */}
              <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-800">
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                  <span>10. Rating Wisata</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Skor Rating (1-5)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={rating}
                      readOnly
                      className="mt-0.5 w-full rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 font-medium">Jumlah Ulasan</label>
                    <input
                      type="number"
                      value={totalReviews}
                      readOnly
                      className="mt-0.5 w-full rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-amber-700 font-semibold">
                  {totalReviews ? `★ ${rating} dari ${totalReviews} ulasan pengunjung` : 'Belum ada ulasan.'}
                </p>
              </div>
            </div>

            {/* 11. Prediksi Kepadatan */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Users className="h-3.5 w-3.5 text-slate-500" />
                <span>11. Prediksi Kepadatan Pengunjung</span>
              </label>
              <input
                type="text"
                value={data.crowdPrediction || ''}
                onChange={(e) => setData({ ...data, crowdPrediction: e.target.value })}
                placeholder="Contoh: Rendah (Pagi: 07-10) • Sedang (Siang) • Padat / Ramai (Sore: 15-18)"
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
              />
            </div>

            {/* 12. Rekomendasi */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                <span>12. Rekomendasi Wisatawan</span>
              </label>
              <textarea
                rows={2}
                value={data.recommendation || ''}
                onChange={(e) => setData({ ...data, recommendation: e.target.value })}
                placeholder="Rekomendasi jam kunjungan, spot favorit, dan tips liburan terbaik..."
                className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Kolom Kanan: 7. Fasilitas & Tata Tertib */}
        <div className="flex flex-col gap-6">
          {/* 7. Fasilitas */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">7. Fasilitas Wisata</h2>
                <p className="text-xs text-slate-500">Fasilitas yang disediakan untuk wisatawan.</p>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {data.facilities.length} Pos
              </span>
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newFacility}
                onChange={(e) => setNewFacility(e.target.value)}
                placeholder="Tambah fasilitas..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddFacility}
                className="rounded-xl bg-[#286EF2] px-3 py-2 text-xs font-bold text-white hover:bg-blue-600 transition"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-3 space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {data.facilities.map((fac, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-blue-50/60 px-3 py-2 text-xs text-slate-700 border border-blue-100/60"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[#286EF2]" />
                    {fac}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFacility(idx)}
                    className="text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tata Tertib / Peraturan Tambahan */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
            <h2 className="text-base font-bold text-slate-900">Tata Tertib Kunjungan</h2>
            <p className="text-xs text-slate-500">Aturan kepatuhan bagi seluruh wisatawan.</p>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="Tambah peraturan..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-3 space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {data.rules.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700 border border-slate-200/60"
                >
                  <span className="flex items-center gap-2">
                    <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                    {rule}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(idx)}
                    className="text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </form>
  );
}
