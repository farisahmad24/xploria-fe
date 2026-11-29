import { ExternalLink, FileText } from 'lucide-react';
import MapPicker from '@/components/places/MapPicker';
import OfficialDiff from '@/components/places/OfficialDiff';
import { DOCUMENT_INFO, OPERATOR_TYPES, isGoogleMapsLink } from '@/lib/mitraRegistration';
import { osmLink, toOfficial, usePlaces } from '@/lib/places';
import type { DocumentKey, FileMeta, MitraRegistration } from '@/types/mitraRegistration';

const formatSize = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Rincian pengajuan dari form pendaftaran mitra, untuk diperiksa Super Admin. */
export default function RegistrationDetails({ registration }: { registration: MitraRegistration }) {
  const files: [string, FileMeta][] = [
    ...Object.entries(registration.documents).map(
      ([key, meta]): [string, FileMeta] => [DOCUMENT_INFO[key as DocumentKey]?.label ?? key, meta]
    ),
    ...registration.photos.map((meta, index): [string, FileMeta] => [`Foto lokasi ${index + 1}`, meta]),
  ];

  const rows = [
    ['Jenis pengelola', OPERATOR_TYPES[registration.operatorType]?.label],
    ['Nama badan / usaha', registration.operatorName || '-'],
    ['NIB', registration.nibNumber || '-'],
    ['NPWP', registration.npwpNumber],
    ['Patokan', registration.landmark || '-'],
  ];

  // Dicek ulang sebelum dijadikan tautan, karena data tersimpan bisa diubah dari browser.
  const mapsLink = registration.mapsLink?.trim() ?? '';
  const lat = Number(registration.lat);
  const lng = Number(registration.lng);
  const hasPoint = !!registration.lat && !!registration.lng && Number.isFinite(lat) && Number.isFinite(lng);

  const claimed = usePlaces().find((place) => place.id === registration.placeId);
  // Setelah disetujui, data tempat sudah sama dengan pengajuan sehingga perbandingan tidak perlu.
  const showClaim = claimed && claimed.managerAccount !== registration.email;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Data Pengajuan</h3>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          {rows.map(([term, detail]) => (
            <div key={term} className="min-w-0">
              <dt className="text-[10px] font-bold uppercase text-slate-400">{term}</dt>
              <dd className="mt-0.5 break-words font-semibold text-slate-800">{detail}</dd>
            </div>
          ))}
        </dl>
        {hasPoint ? (
          <div className="mt-3">
            <MapPicker lat={lat} lng={lng} />
            <a
              href={osmLink(lat, lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#286EF2] px-3 py-2 text-xs font-bold text-white hover:bg-blue-600"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka di OpenStreetMap
            </a>
          </div>
        ) : isGoogleMapsLink(mapsLink) ? (
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#286EF2] px-3 py-2 text-xs font-bold text-white hover:bg-blue-600"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka lokasi di Google Maps
          </a>
        ) : (
          <p className="mt-3 text-xs font-semibold text-rose-600">Titik lokasi tidak tersedia.</p>
        )}
      </div>

      {showClaim && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Klaim Tempat: {claimed.name}</h3>
          <p className="mb-2 mt-1 text-[11px] text-slate-500">
            Koreksi dari pengaju akan menggantikan data daftar bila disetujui.
          </p>
          <OfficialDiff
            before={toOfficial(claimed)}
            after={{
              name: registration.destinationName,
              category: registration.category,
              city: registration.city,
              district: registration.district,
              village: registration.village,
              address: registration.address,
              lat: hasPoint ? lat : claimed.lat,
              lng: hasPoint ? lng : claimed.lng,
            }}
            beforeLabel="Di daftar"
            afterLabel="Dari pengaju"
          />
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Berkas Terlampir</h3>
        <p className="mt-1 text-[11px] text-amber-700">
          Mode simulasi: isi berkas tidak disimpan, hanya nama dan ukurannya. Pratinjau menunggu backend.
        </p>
        <ul className="mt-2 divide-y divide-slate-100">
          {files.map(([label, meta]) => (
            <li key={label} className="flex items-center gap-2 py-2 text-xs">
              <FileText className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-slate-800">{label}</span>
                <span className="block truncate text-slate-500">{meta.name}</span>
              </span>
              <span className="shrink-0 text-slate-400">{formatSize(meta.size)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
