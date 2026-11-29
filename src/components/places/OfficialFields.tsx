import MapPicker from '@/components/places/MapPicker';
import { LAMPUNG_REGIONS, MITRA_CATEGORIES } from '@/lib/mitraRegistration';
import type { OfficialData } from '@/types/place';

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-[#286EF2] focus:outline-none focus:ring-2 focus:ring-blue-100';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-500';

export function officialError(data: OfficialData): string | null {
  if (data.name.trim().length < 3) return 'Nama tempat minimal 3 karakter.';
  if (!data.city) return 'Pilih kabupaten / kota.';
  if (!data.district.trim() || !data.village.trim() || !data.address.trim()) {
    return 'Kecamatan, desa / kelurahan, dan alamat jalan wajib diisi.';
  }
  if (data.lat === null || data.lng === null) return 'Taruh titik pintu masuk di peta.';
  return null;
}

/** Isian data resmi tempat, dipakai Super Admin dan form pengajuan perubahan. */
export default function OfficialFields({ value, onChange }: { value: OfficialData; onChange: (data: OfficialData) => void }) {
  const set = <K extends keyof OfficialData>(key: K, next: OfficialData[K]) => onChange({ ...value, [key]: next });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        Nama tempat wisata
        <input className={inputClass} value={value.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label className={labelClass}>
        Kategori
        <select className={inputClass} value={value.category} onChange={(e) => set('category', e.target.value as OfficialData['category'])}>
          {MITRA_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Kabupaten / kota
        <select className={inputClass} value={value.city} onChange={(e) => set('city', e.target.value)}>
          <option value="">Pilih kabupaten / kota</option>
          {LAMPUNG_REGIONS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Kecamatan
        <input className={inputClass} value={value.district} onChange={(e) => set('district', e.target.value)} />
      </label>
      <label className={labelClass}>
        Desa / kelurahan
        <input className={inputClass} value={value.village} onChange={(e) => set('village', e.target.value)} />
      </label>
      <label className={labelClass}>
        Alamat jalan
        <input className={inputClass} value={value.address} onChange={(e) => set('address', e.target.value)} />
      </label>
      <div className="sm:col-span-2">
        <span className={`${labelClass} mb-1`}>Titik pintu masuk</span>
        <MapPicker
          lat={value.lat}
          lng={value.lng}
          region={value.city}
          onChange={(lat, lng) => onChange({ ...value, lat, lng })}
        />
      </div>
    </div>
  );
}
