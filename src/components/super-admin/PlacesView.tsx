import { useState, type FormEvent } from 'react';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import Alert from '@/components/common/Alert';
import TablePager, { TableSize, useTablePager } from '@/components/common/TablePager';
import type { ToastFn } from '@/components/common/feedback';
import HoursEditor from '@/components/places/HoursEditor';
import OfficialFields, { officialError } from '@/components/places/OfficialFields';
import { LAMPUNG_REGIONS, MITRA_CATEGORIES, getRegistrations } from '@/lib/mitraRegistration';
import { useActivations } from '@/lib/onlineSales';
import { VISIT_MINUTES, defaultHours, hoursError, newPlaceId, savePlace, usePlaces } from '@/lib/places';
import { DEMO_ACCOUNT } from '@/lib/profile';
import type { Place } from '@/types/place';
import type { MitraAccount } from '@/types/superAdmin';

const emptyPlace = (): Place => ({
  id: newPlaceId(),
  name: '',
  category: MITRA_CATEGORIES[0],
  city: '',
  district: '',
  village: '',
  address: '',
  lat: null,
  lng: null,
  hours: null,
  visitMinutes: VISIT_MINUTES[MITRA_CATEGORIES[0]],
  temporarilyClosed: false,
  managerAccount: null,
});

const filterClass =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus:border-[#286EF2] focus:outline-none';

export default function PlacesView({ mitraList, onToast }: { mitraList: MitraAccount[]; onToast: ToastFn }) {
  const places = usePlaces();
  const activations = useActivations();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState<Place | null>(null);

  const managerInfo = (place: Place) => {
    const account = place.managerAccount;
    if (!account) return { name: '-', online: '-' };
    const registration = getRegistrations().find(
      (item) => item.email === (account === DEMO_ACCOUNT ? 'wisata1@xploria.com' : account)
    );
    const status = mitraList.find((mitra) => mitra.id === registration?.id)?.status;
    const name =
      account === DEMO_ACCOUNT ? 'Akun demo' : registration?.operatorName || registration?.fullName || account;
    if (status === 'SUSPENDED') return { name: `${name} (disuspend)`, online: 'Mati' };
    return { name, online: activations[account]?.status === 'active' ? 'Aktif' : 'Belum' };
  };

  const shown = places.filter(
    (place) =>
      place.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!city || place.city === city) &&
      (!category || place.category === category)
  );

  const table = useTablePager(shown, [query, city, category].join('|'));

  if (editing) {
    const isNew = !places.some((place) => place.id === editing.id);
    return (
      <PlaceForm
        key={editing.id}
        initial={editing}
        isNew={isNew}
        onBack={() => setEditing(null)}
        onSave={(place) => {
          if (!savePlace(place)) {
            onToast('Gagal menyimpan di browser ini.', 'error');
            return;
          }
          onToast(`${place.name} ${isNew ? 'ditambahkan' : 'diperbarui'}.`);
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Tempat Wisata</h1>
          <p className="text-sm text-slate-500">Daftar tempat di Lampung untuk itinerary dan navigasi aplikasi.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(emptyPlace());
            window.scrollTo({ top: 0 });
          }}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#286EF2] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-600"
        >
          <Plus className="h-4 w-4" />
          Tambah Tempat
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama tempat"
            aria-label="Cari nama tempat"
            className={`${filterClass} w-full pl-9`}
          />
        </div>
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Saring kabupaten / kota" className={filterClass}>
          <option value="">Semua kab / kota</option>
          {LAMPUNG_REGIONS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Saring kategori" className={filterClass}>
          <option value="">Semua kategori</option>
          {MITRA_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <TableSize {...table.pager} />
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-12 px-3 py-4 text-center">No</th>
                {['Nama', 'Kabupaten / Kota', 'Pengelola', 'Jual Online', 'Aksi'].map((title) => (
                  <th key={title} className="px-5 py-4">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    Tidak ada tempat yang cocok.
                  </td>
                </tr>
              )}
              {table.rows.map((place, index) => {
                const manager = managerInfo(place);
                return (
                  <tr key={place.id}>
                    <td className="w-12 px-3 py-4 text-center font-mono text-xs text-slate-400">{table.start + index + 1}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{place.name}</p>
                      <p className="text-xs text-slate-400">
                        {place.category}
                        {place.lat === null && ' · titik belum diisi'}
                        {place.temporarilyClosed && ' · tutup sementara'}
                      </p>
                    </td>
                    <td className="px-5 py-4">{place.city}</td>
                    <td className="px-5 py-4">{manager.name}</td>
                    <td className="px-5 py-4">{manager.online}</td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(place);
                          window.scrollTo({ top: 0 });
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePager {...table.pager} />
      </div>
    </div>
  );
}

function PlaceForm({
  initial,
  isNew,
  onBack,
  onSave,
}: {
  initial: Place;
  isNew: boolean;
  onBack: () => void;
  onSave: (place: Place) => void;
}) {
  const [place, setPlace] = useState(initial);
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = officialError(place) ?? (place.hours ? hoursError(place.hours) : null);
    if (problem) {
      setError(problem);
      return;
    }
    onSave({ ...place, name: place.name.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke daftar
      </button>
      <h1 className="text-2xl font-black tracking-tight text-slate-900">{isNew ? 'Tambah Tempat Wisata' : initial.name}</h1>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <OfficialFields value={place} onChange={(data) => setPlace({ ...place, ...data })} />
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
        <h2 className="text-sm font-black text-slate-900">Info kunjungan (opsional, bisa dilengkapi pengelola)</h2>
        {place.hours ? (
          <HoursEditor value={place.hours} onChange={(hours) => setPlace({ ...place, hours })} />
        ) : (
          <button
            type="button"
            onClick={() => setPlace({ ...place, hours: defaultHours() })}
            className="rounded-xl border border-dashed border-[#286EF2]/50 px-4 py-2.5 text-xs font-bold text-[#286EF2] hover:bg-blue-50"
          >
            Isi jam buka per hari
          </button>
        )}
        <label className="block text-xs font-bold text-slate-600">
          Lama kunjungan (menit)
          <input
            type="number"
            min={15}
            step={15}
            value={place.visitMinutes}
            onChange={(e) => setPlace({ ...place, visitMinutes: Math.max(0, Number(e.target.value)) })}
            className="mt-1 block w-40 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
          <input
            type="checkbox"
            checked={place.temporarilyClosed}
            onChange={(e) => setPlace({ ...place, temporarilyClosed: e.target.checked })}
            className="h-4 w-4 accent-[#286EF2]"
          />
          Tutup sementara (tidak dimasukkan ke itinerary)
        </label>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <button type="submit" className="w-fit rounded-xl bg-[#286EF2] px-6 py-3 text-sm font-bold text-white hover:bg-blue-600">
        Simpan Tempat
      </button>
    </form>
  );
}
