import { formatPoint, osmLink } from '@/lib/places';
import type { OfficialData } from '@/types/place';

const rows: [string, (data: OfficialData) => string][] = [
  ['Nama', (d) => d.name],
  ['Kategori', (d) => d.category],
  ['Kab / kota', (d) => d.city],
  ['Kecamatan', (d) => d.district],
  ['Desa / kelurahan', (d) => d.village],
  ['Alamat', (d) => d.address],
  ['Titik', (d) => formatPoint(d.lat, d.lng)],
];

export const changedCount = (before: OfficialData, after: OfficialData) =>
  rows.filter(([, read]) => read(before) !== read(after)).length;

/** Perbandingan data lama dan baru; hanya baris yang berbeda yang ditampilkan. */
export default function OfficialDiff({
  before,
  after,
  beforeLabel = 'Data lama',
  afterLabel = 'Data baru',
}: {
  before: OfficialData;
  after: OfficialData;
  beforeLabel?: string;
  afterLabel?: string;
}) {
  const changed = rows.filter(([, read]) => read(before) !== read(after));
  if (changed.length === 0) return <p className="text-xs text-slate-500">Tidak ada perbedaan.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="text-[10px] font-bold uppercase text-slate-400">
          <tr>
            <th className="py-1 pr-3">Data</th>
            <th className="py-1 pr-3">{beforeLabel}</th>
            <th className="py-1">{afterLabel}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {changed.map(([label, read]) => (
            <tr key={label}>
              <td className="py-1.5 pr-3 font-bold text-slate-600">{label}</td>
              <td className="py-1.5 pr-3 text-slate-500">{read(before)}</td>
              <td className="py-1.5 font-semibold text-slate-900">{read(after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {after.lat !== null && after.lng !== null && (
        <a href={osmLink(after.lat, after.lng)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-bold text-[#286EF2] hover:underline">
          Lihat titik baru di OpenStreetMap
        </a>
      )}
    </div>
  );
}
