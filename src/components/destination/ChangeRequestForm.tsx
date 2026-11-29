import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import Alert from '@/components/common/Alert';
import { changedCount } from '@/components/places/OfficialDiff';
import OfficialFields, { officialError } from '@/components/places/OfficialFields';
import { toOfficial } from '@/lib/places';
import type { OfficialData, Place } from '@/types/place';

type Props = {
  place: Place;
  onBack: () => void;
  onSubmit: (after: OfficialData, reason: string) => void;
};

export default function ChangeRequestForm({ place, onBack, onSubmit }: Props) {
  const [data, setData] = useState<OfficialData>(() => toOfficial(place));
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem =
      officialError(data) ??
      (changedCount(toOfficial(place), data) === 0 ? 'Belum ada data yang diubah.' : null) ??
      (reason.trim().length < 10 ? 'Tulis alasan perubahan (minimal 10 karakter).' : null);
    if (problem) {
      setError(problem);
      return;
    }
    onSubmit({ ...data, name: data.name.trim() }, reason.trim());
  };

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke profil
      </button>
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Ajukan Perubahan Data Resmi</h1>
        <p className="text-sm text-slate-500">Data lama tetap berlaku sampai Super Admin menyetujui.</p>
      </div>
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <OfficialFields value={data} onChange={setData} />
      </div>
      <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Alasan perubahan
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-slate-800 focus:border-[#286EF2] focus:outline-none"
        />
      </label>
      {error && <Alert tone="error">{error}</Alert>}
      <button type="submit" className="w-fit rounded-xl bg-[#286EF2] px-6 py-3 text-sm font-bold text-white hover:bg-blue-600">
        Kirim Pengajuan
      </button>
    </form>
  );
}
