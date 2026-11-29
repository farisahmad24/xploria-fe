import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, FileText, Trash2, Upload } from 'lucide-react';
import Alert from '@/components/common/Alert';
import MapPicker from '@/components/places/MapPicker';
import PlaceSearch from '@/components/places/PlaceSearch';
import { formatPoint, placeAvailability, usePlaces } from '@/lib/places';
import type { Place } from '@/types/place';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';
import {
  DOCUMENT_FILE_TYPES,
  DOCUMENT_INFO,
  LAMPUNG_REGIONS,
  MAX_PHOTOS,
  MITRA_CATEGORIES,
  OPERATOR_TYPES,
  PHOTO_FILE_TYPES,
  PROVINCE,
  emptyRegistration,
  findRegistrationByEmail,
  getDocumentList,
  getReview,
  submitRegistration,
  validateFile,
  validateStep,
  valuesFromRegistration,
  type RegistrationErrors,
} from '@/lib/mitraRegistration';
import type { DocumentKey, RegistrationFiles, RegistrationValues } from '@/types/mitraRegistration';

type Props = {
  /** Diisi saat ajukan ulang. */
  previousEmail?: string;
  onBackToLogin: () => void;
  onSubmitted: (email: string) => void;
};

const STEPS = ['Akun', 'Destinasi', 'Legalitas & Kirim'];

const inputClass = (hasError: boolean) =>
  `w-full rounded-2xl border bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-slate-800 placeholder:font-normal placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100/60 ${
    hasError ? 'border-rose-400' : 'border-transparent focus:border-[#286EF2]'
  }`;

function Field({
  label,
  error,
  optional,
  hint,
  wide,
  children,
}: {
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
        {optional && <span className="ml-1 font-medium normal-case text-slate-400">(opsional)</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-medium text-rose-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-slate-400">{hint}</span>
      ) : null}
    </label>
  );
}

export default function MitraRegistrationPage({ previousEmail, onBackToLogin, onSubmitted }: Props) {
  const [previous] = useState(() => (previousEmail ? findRegistrationByEmail(previousEmail) : undefined));
  const review = previous ? getReview(previous) : null;
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<RegistrationValues>(() =>
    previous ? valuesFromRegistration(previous) : emptyRegistration
  );
  const [files, setFiles] = useState<RegistrationFiles>({ documents: {}, photos: [] });
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const places = usePlaces();
  // 'search': pilih dari daftar dulu. 'form': isian tempat (klaim atau tempat baru).
  const [placeMode, setPlaceMode] = useState<'search' | 'form'>(previous ? 'form' : 'search');
  const claimed = places.find((place) => place.id === values.placeId);

  const fillPlace = (place: Place | null, typedName: string) => {
    setValues((current) => ({
      ...current,
      placeId: place?.id ?? '',
      destinationName: place?.name ?? typedName,
      category: place?.category ?? '',
      city: place?.city ?? '',
      district: place?.district ?? '',
      village: place?.village ?? '',
      address: place?.address ?? '',
      lat: place?.lat?.toString() ?? '',
      lng: place?.lng?.toString() ?? '',
    }));
    setPlaceMode('form');
    setErrors({});
    setFormError('');
  };

  const set = <K extends keyof RegistrationValues>(key: K, value: RegistrationValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  };

  const textProps = (key: Exclude<keyof RegistrationValues, 'agreeTruth' | 'agreeData'>) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    className: inputClass(!!errors[key]),
    'aria-invalid': !!errors[key],
  });

  const digitProps = (key: 'nik' | 'nibNumber' | 'npwpNumber', maxLength: number) => ({
    ...textProps(key),
    inputMode: 'numeric' as const,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value.replace(/\D/g, '').slice(0, maxLength)),
  });

  const handleDocument = (key: DocumentKey, file: File | undefined) => {
    const error = file ? validateFile(file, DOCUMENT_FILE_TYPES) : null;
    setFiles((current) => ({
      ...current,
      documents: { ...current.documents, [key]: error ? undefined : file },
    }));
    setErrors((current) => ({ ...current, [`doc_${key}`]: error ?? undefined }));
    setFormError('');
  };

  const handlePhotos = (selected: File[]) => {
    let error: string | undefined;
    const accepted = selected.filter((file) => {
      const problem = validateFile(file, PHOTO_FILE_TYPES);
      if (problem) error = `${file.name}: ${problem}`;
      return !problem;
    });
    if (files.photos.length + accepted.length > MAX_PHOTOS) error = `Maksimal ${MAX_PHOTOS} foto`;
    setFiles((current) => ({ ...current, photos: [...current.photos, ...accepted].slice(0, MAX_PHOTOS) }));
    setErrors((current) => ({ ...current, photos: error }));
    setFormError('');
  };

  const goToStep = (next: number) => {
    setStep(next);
    setErrors({});
    setFormError('');
    window.scrollTo({ top: 0 });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (step === 1 && placeMode === 'search') {
      setFormError('Pilih tempat dari daftar atau tambah tempat baru.');
      return;
    }
    const nextErrors = validateStep(step, values, files);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      setFormError('Periksa kembali isian yang ditandai merah.');
      return;
    }
    if (step < STEPS.length - 1) {
      goToStep(step + 1);
      return;
    }
    if (submitting) return;
    if (claimed && placeAvailability(claimed, values.email) !== 'tersedia') {
      setFormError('Tempat yang dipilih sudah diklaim pihak lain. Kembali ke langkah Destinasi dan pilih ulang.');
      return;
    }
    setSubmitting(true);
    let saved = null;
    try {
      saved = await submitRegistration(values, files);
    } catch {
      saved = null; // enkripsi tidak tersedia di luar localhost / HTTPS
    }
    setSubmitting(false);
    if (!saved) {
      setFormError('Pengajuan gagal disimpan. Pastikan dibuka lewat localhost / HTTPS dan penyimpanan browser tidak diblokir.');
      return;
    }
    window.scrollTo({ top: 0 });
    onSubmitted(saved.email);
  };

  return (
    <div className="min-h-screen bg-[#EBF0F8] px-4 py-6 font-sans sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <img src={logoHorizontal} alt="Xploria" className="h-9 w-auto" />
          <p className="text-sm text-slate-500">
            Sudah punya akun?{' '}
            <button type="button" onClick={onBackToLogin} className="font-bold text-[#286EF2] hover:underline">
              Masuk
            </button>
          </p>
        </div>

        <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Pengajuan Mitra Pengelola Wisata<span className="text-[#286EF2]">.</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Untuk pengelola usaha di sektor pariwisata. Akses dasbor diberikan setelah data divalidasi Super Admin Xploria.
        </p>

        {previous && (
          <Alert tone="warning" title="Pengajuan ulang. Data sebelumnya sudah terisi." className="mt-4">
            {review?.rejectionReason && <p className="mt-1">Alasan penolakan: {review.rejectionReason}</p>}
            {review?.rejectionNote && <p className="mt-1">Catatan: {review.rejectionNote}</p>}
            <p className="mt-1">Password, dokumen, dan foto perlu diisi lagi.</p>
          </Alert>
        )}

        <ol className="mt-6 grid grid-cols-3 gap-2">
          {STEPS.map((label, index) => (
            <li
              key={label}
              aria-current={index === step ? 'step' : undefined}
              className={`border-t-4 pt-2 text-xs font-bold ${
                index <= step ? 'border-[#286EF2] text-[#286EF2]' : 'border-slate-300 text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1">
                {index < step ? <Check className="h-3.5 w-3.5 shrink-0" /> : `${index + 1}.`} {label}
              </span>
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} noValidate className="mt-5 rounded-3xl bg-white p-5 shadow-xl shadow-blue-900/5 sm:p-8">
          {step === 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama lengkap penanggung jawab" error={errors.fullName} hint="Sesuai KTP" wide>
                <input type="text" autoComplete="name" {...textProps('fullName')} />
              </Field>
              <Field label="Email" error={errors.email} hint="Dipakai untuk login">
                <input type="email" autoComplete="email" {...textProps('email')} />
              </Field>
              <Field label="Nomor WhatsApp" error={errors.whatsapp}>
                <input type="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" {...textProps('whatsapp')} />
              </Field>
              <Field label="Password" error={errors.password} hint="Minimal 8 karakter">
                <input type="password" autoComplete="new-password" {...textProps('password')} />
              </Field>
              <Field label="Ulangi password" error={errors.confirmPassword}>
                <input type="password" autoComplete="new-password" {...textProps('confirmPassword')} />
              </Field>
            </div>
          )}

          {step === 1 && placeMode === 'search' && (
            <PlaceSearch places={places} email={values.email} onPick={fillPlace} />
          )}

          {step === 1 && placeMode === 'form' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-blue-50/60 px-4 py-3 text-xs text-slate-600 sm:col-span-2">
                <span>
                  {claimed ? (
                    <>
                      Mengklaim <b>{claimed.name}</b>. Betulkan jika ada data yang keliru.
                    </>
                  ) : (
                    'Tempat baru, belum ada di daftar.'
                  )}
                </span>
                <button type="button" onClick={() => setPlaceMode('search')} className="font-bold text-[#286EF2] hover:underline">
                  Cari tempat lain
                </button>
              </div>
              <Field label="Nama tempat wisata" error={errors.destinationName} wide>
                <input type="text" {...textProps('destinationName')} />
              </Field>
              <Field label="Kategori wisata" error={errors.category}>
                <select {...textProps('category')}>
                  <option value="">Pilih kategori</option>
                  {MITRA_CATEGORIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <Field label="Jenis pengelola" error={errors.operatorType} hint="Menentukan dokumen yang diminta">
                <select {...textProps('operatorType')}>
                  <option value="">Pilih jenis pengelola</option>
                  {Object.entries(OPERATOR_TYPES).map(([key, item]) => (
                    <option key={key} value={key}>{item.label}</option>
                  ))}
                </select>
              </Field>
              <Field
                label="Nama badan / usaha pengelola"
                error={errors.operatorName}
                optional={values.operatorType === 'perorangan'}
                wide
              >
                <input type="text" {...textProps('operatorName')} />
              </Field>
              <Field label="Provinsi">
                <input type="text" value={PROVINCE} readOnly className={`${inputClass(false)} cursor-not-allowed text-slate-500`} />
              </Field>
              <Field label="Kabupaten / kota" error={errors.city}>
                <select {...textProps('city')}>
                  <option value="">Pilih kabupaten / kota</option>
                  {LAMPUNG_REGIONS.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <Field label="Kecamatan" error={errors.district}>
                <input type="text" {...textProps('district')} />
              </Field>
              <Field label="Desa / kelurahan" error={errors.village}>
                <input type="text" {...textProps('village')} />
              </Field>
              <Field label="Alamat jalan" error={errors.address} wide>
                <input type="text" placeholder="Nama jalan, nomor, RT / RW" {...textProps('address')} />
              </Field>
              <Field label="Patokan" error={errors.landmark} optional wide>
                <input type="text" placeholder="Misal: 200 m dari balai desa" {...textProps('landmark')} />
              </Field>
              <div className="sm:col-span-2">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Titik pintu masuk di peta
                </span>
                <MapPicker
                  lat={values.lat ? Number(values.lat) : null}
                  lng={values.lng ? Number(values.lng) : null}
                  region={values.city}
                  onChange={(lat, lng) => {
                    setValues((current) => ({ ...current, lat: String(lat), lng: String(lng) }));
                    setErrors((current) => ({ ...current, lat: undefined }));
                    setFormError('');
                  }}
                />
                {errors.lat && <p className="mt-1 text-xs font-medium text-rose-600">{errors.lat}</p>}
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Foto lokasi (1-{MAX_PHOTOS} foto)
                </span>
                <label
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-4 text-xs font-bold text-[#286EF2] focus-within:ring-4 focus-within:ring-blue-100 hover:bg-blue-50 ${
                    errors.photos ? 'border-rose-400' : 'border-[#286EF2]/50'
                  }`}
                >
                  <Upload className="h-4 w-4" />
                  Pilih foto (JPG / PNG, maks. 2 MB)
                  <input
                    type="file"
                    multiple
                    accept={PHOTO_FILE_TYPES.join(',')}
                    className="sr-only"
                    aria-invalid={!!errors.photos}
                    onChange={(e) => {
                      handlePhotos(Array.from(e.target.files ?? []));
                      e.target.value = '';
                    }}
                  />
                </label>
                {errors.photos && <p className="mt-1 text-xs font-medium text-rose-600">{errors.photos}</p>}
                {files.photos.map((photo, index) => (
                  <div key={`${photo.name}-${index}`} className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="min-w-0 flex-1 truncate">{photo.name}</span>
                    <button
                      type="button"
                      aria-label={`Hapus ${photo.name}`}
                      onClick={() => setFiles((c) => ({ ...c, photos: c.photos.filter((_, i) => i !== index) }))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="NIK penanggung jawab" error={errors.nik} hint="16 angka sesuai KTP">
                  <input type="text" {...digitProps('nik', 16)} />
                </Field>
                <Field label="Jabatan" error={errors.position}>
                  <input type="text" placeholder="Direktur, Ketua, Pemilik" {...textProps('position')} />
                </Field>
                <Field
                  label="Nomor NIB"
                  error={errors.nibNumber}
                  hint="13 angka"
                  optional={!getDocumentList(values.operatorType).find((d) => d.key === 'nib')?.required}
                >
                  <input type="text" {...digitProps('nibNumber', 13)} />
                </Field>
                <Field label="Nomor NPWP" error={errors.npwpNumber} hint="15 atau 16 angka">
                  <input type="text" {...digitProps('npwpNumber', 16)} />
                </Field>
              </div>

              <div>
                <h2 className="text-sm font-black text-slate-900">Unggah dokumen</h2>
                <p className="text-xs text-slate-500">JPG, PNG, atau PDF, maksimal 2 MB per file.</p>
                <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {getDocumentList(values.operatorType).map(({ key, required }) => {
                    const file = files.documents[key];
                    const error = errors[`doc_${key}`];
                    return (
                      <li key={key} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800">
                            {DOCUMENT_INFO[key].label}
                            {!required && <span className="ml-1 font-medium text-slate-400">(opsional)</span>}
                          </p>
                          <p className={`truncate text-xs ${error ? 'font-medium text-rose-600' : file ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {error ?? file?.name ?? DOCUMENT_INFO[key].hint}
                          </p>
                        </div>
                        <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#286EF2] focus-within:ring-4 focus-within:ring-blue-100 hover:bg-blue-50">
                          <Upload className="h-3.5 w-3.5" />
                          {file ? 'Ganti file' : 'Pilih file'}
                          <input
                            type="file"
                            accept={DOCUMENT_FILE_TYPES.join(',')}
                            className="sr-only"
                            aria-label={DOCUMENT_INFO[key].label}
                            aria-invalid={!!error}
                            onChange={(e) => {
                              if (e.target.files?.[0]) handleDocument(key, e.target.files[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <h2 className="text-sm font-black text-slate-900">Ringkasan pengajuan</h2>
                <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                  {[
                    ['Penanggung jawab', values.fullName],
                    ['Email', values.email],
                    ['Tempat wisata', values.destinationName],
                    ['Jenis pengelola', values.operatorType ? OPERATOR_TYPES[values.operatorType].label : ''],
                    ['Kategori', values.category],
                    ['Lokasi', `${values.city}, ${values.province}`],
                    ['Titik lokasi', values.lat ? formatPoint(Number(values.lat), Number(values.lng)) : ''],
                  ].map(([term, detail]) => (
                    <div key={term} className="min-w-0">
                      <dt className="text-slate-400">{term}</dt>
                      <dd className="break-words font-semibold text-slate-800">{detail}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="space-y-2">
                {(
                  [
                    ['agreeTruth', 'Saya menyatakan data dan dokumen yang diunggah benar dan dapat dipertanggungjawabkan.'],
                    ['agreeData', 'Saya setuju data pribadi dan dokumen usaha diproses Xploria untuk keperluan verifikasi.'],
                  ] as const
                ).map(([key, text]) => (
                  <label key={key} className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={values[key]}
                      onChange={(e) => set(key, e.target.checked)}
                      aria-invalid={!!errors[key]}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#286EF2]"
                    />
                    <span className={errors[key] ? 'font-medium text-rose-600' : ''}>{text}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {formError && (
            <Alert tone="error" className="mt-5">
              {formError}
            </Alert>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => (step === 0 ? onBackToLogin() : goToStep(step - 1))}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F4FA] px-5 py-3 text-xs font-bold text-slate-600 hover:bg-[#E4ECF7]"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#286EF2] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:bg-[#1a5adb]"
            >
              {step === STEPS.length - 1 ? 'Kirim Pengajuan' : 'Lanjut'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
