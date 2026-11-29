import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { placeAvailability } from '@/lib/places';
import type { Place } from '@/types/place';

type Props = {
  places: Place[];
  /** Email pendaftar, agar pengajuannya sendiri tidak menghalangi. */
  email: string;
  /** place null berarti tambah tempat baru dengan nama yang diketik. */
  onPick: (place: Place | null, typedName: string) => void;
};

const MAX_RESULTS = 6;

/** Cari tempat di daftar sebelum menambah baru, agar tidak terdaftar dua kali. */
export default function PlaceSearch({ places, email, onPick }: Props) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = places.filter((place) => `${place.name} ${place.city}`.toLowerCase().includes(term));

  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Cari tempat wisata kamu
        <span className="relative mt-1 block">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            placeholder="Nama tempat atau kabupaten / kota"
            className="w-full rounded-2xl border border-transparent bg-[#F4F7FC] py-2.5 pl-10 pr-4 text-sm font-semibold normal-case tracking-normal text-slate-800 focus:border-[#286EF2] focus:bg-white focus:outline-none"
          />
        </span>
      </label>

      <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {matches.slice(0, MAX_RESULTS).map((place) => {
          const status = placeAvailability(place, email);
          return (
            <li key={place.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-800">{place.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {place.district}, {place.city}
                </p>
              </div>
              {status === 'tersedia' ? (
                <button
                  type="button"
                  onClick={() => onPick(place, '')}
                  aria-label={`Pilih ${place.name}`}
                  className="rounded-xl bg-[#286EF2] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600"
                >
                  Pilih
                </button>
              ) : (
                <span className="text-xs font-semibold text-slate-400">
                  {status === 'sudah-dikelola' ? 'Sudah ada pengelola' : 'Sedang diajukan'}
                </span>
              )}
            </li>
          );
        })}
        {matches.length === 0 && <li className="px-4 py-3 text-xs text-slate-500">Tidak ditemukan.</li>}
      </ul>
      {matches.length > MAX_RESULTS && (
        <p className="mt-1 text-xs text-slate-400">Ketik nama tempat untuk mempersempit hasil.</p>
      )}

      <button
        type="button"
        onClick={() => onPick(null, query.trim())}
        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#286EF2]/50 px-4 py-2.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50"
      >
        <Plus className="h-4 w-4" />
        Tidak ada di daftar? Tambah tempat baru
      </button>
    </div>
  );
}
