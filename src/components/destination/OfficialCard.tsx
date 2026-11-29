import { Lock, PencilLine } from 'lucide-react';
import Alert from '@/components/common/Alert';
import MapPicker from '@/components/places/MapPicker';
import OfficialDiff from '@/components/places/OfficialDiff';
import { formatLocation } from '@/lib/places';
import type { ChangeRequest, Place } from '@/types/place';

type Props = {
  place: Place;
  change: ChangeRequest | null;
  canRequestChange: boolean;
  onRequest: () => void;
};

/** Data resmi yang sudah diverifikasi: hanya bisa dibaca di profil. */
export default function OfficialCard({ place, change, canRequestChange, onRequest }: Props) {
  const pending = change?.status === 'pending';

  return (
    <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-[#286EF2]" />
          <div>
            <h2 className="text-base font-bold text-slate-900">Data Resmi Tempat Wisata</h2>
            <p className="text-xs text-slate-500">Sudah diverifikasi. Perubahan perlu persetujuan Super Admin.</p>
          </div>
        </div>
        {canRequestChange && !pending && (
          <button
            type="button"
            onClick={onRequest}
            className="inline-flex items-center gap-2 rounded-xl border border-[#286EF2]/40 px-4 py-2 text-xs font-bold text-[#286EF2] hover:bg-blue-50"
          >
            <PencilLine className="h-4 w-4" />
            Ajukan Perubahan
          </button>
        )}
      </div>

      {pending && change && (
        <Alert tone="warning" title="Perubahan menunggu persetujuan. Data lama masih berlaku.">
          <div className="mt-2">
            <OfficialDiff before={change.before} after={change.after} />
          </div>
        </Alert>
      )}
      {change?.status === 'rejected' && (
        <Alert tone="error" title="Pengajuan perubahan terakhir ditolak">
          {change.reviewNote}
        </Alert>
      )}

      <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
        {[
          ['2. Nama Tempat (Objek Wisata)', place.name],
          ['Kategori', place.category],
          ['3. Lokasi & Alamat Lengkap', formatLocation(place)],
        ].map(([term, detail]) => (
          <div key={term}>
            <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">{term}</dt>
            <dd className="mt-1 font-semibold text-slate-800">{detail}</dd>
          </div>
        ))}
      </dl>
      <MapPicker lat={place.lat} lng={place.lng} />
    </section>
  );
}
