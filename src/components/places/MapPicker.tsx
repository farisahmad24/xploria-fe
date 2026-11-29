import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatPoint } from '@/lib/places';

type Props = {
  lat: number | null;
  lng: number | null;
  /** Tanpa onChange, peta hanya untuk dilihat. */
  onChange?: (lat: number, lng: number) => void;
  /** Titik tengah awal bila belum ada titik, biasanya kabupaten yang dipilih. */
  region?: string;
};

const LAMPUNG_CENTER: [number, number] = [-5.2, 105.0];

// Perkiraan pusat wilayah, hanya untuk mengarahkan peta.
const REGION_CENTERS: Record<string, [number, number]> = {
  'Kabupaten Lampung Barat': [-5.03, 104.08],
  'Kabupaten Lampung Selatan': [-5.6, 105.55],
  'Kabupaten Lampung Tengah': [-4.9, 105.25],
  'Kabupaten Lampung Timur': [-5.1, 105.65],
  'Kabupaten Lampung Utara': [-4.82, 104.88],
  'Kabupaten Mesuji': [-4.0, 105.35],
  'Kabupaten Pesawaran': [-5.45, 105.1],
  'Kabupaten Pesisir Barat': [-5.19, 103.93],
  'Kabupaten Pringsewu': [-5.36, 104.97],
  'Kabupaten Tanggamus': [-5.45, 104.65],
  'Kabupaten Tulang Bawang': [-4.35, 105.5],
  'Kabupaten Tulang Bawang Barat': [-4.45, 105.05],
  'Kabupaten Way Kanan': [-4.5, 104.55],
  'Kota Bandar Lampung': [-5.43, 105.26],
  'Kota Metro': [-5.113, 105.307],
};

const pinIcon = L.divIcon({
  className: '',
  html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#286EF2;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 26],
});

const parsePoint = (text: string): [number, number] | null => {
  const match = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
};

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/** Peta OpenStreetMap: klik untuk menaruh titik, geser untuk membetulkan. */
export default function MapPicker({ lat, lng, onChange, region }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const editable = !!onChange;
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState('');

  useEffect(() => {
    if (!holder.current) return;
    const instance = L.map(holder.current, { scrollWheelZoom: false }).setView(LAMPUNG_CENTER, 8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);
    instance.on('click', (event) => changeRef.current?.(round(event.latlng.lat), round(event.latlng.lng)));
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (lat === null || lng === null) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const created = L.marker([lat, lng], { icon: pinIcon, draggable: editable }).addTo(instance);
      created.on('dragend', () => {
        const point = created.getLatLng();
        changeRef.current?.(round(point.lat), round(point.lng));
      });
      marker.current = created;
      instance.setView([lat, lng], 15);
    } else {
      marker.current.setLatLng([lat, lng]);
      if (!instance.getBounds().contains([lat, lng])) instance.panTo([lat, lng]);
    }
  }, [lat, lng, editable]);

  useEffect(() => {
    const center = region ? REGION_CENTERS[region] : undefined;
    if (center && !marker.current) map.current?.setView(center, 11);
  }, [region]);

  const applyTyped = () => {
    if (!typed.trim()) return;
    const point = parsePoint(typed);
    if (!point) {
      setTypedError('Format: -5.45000, 105.26000');
      return;
    }
    setTypedError('');
    setTyped('');
    onChange?.(point[0], point[1]);
    map.current?.setView(point, 15);
  };

  return (
    <div>
      {/* isolate: lapisan peta tidak menimpa menu atau dialog */}
      <div ref={holder} className="relative isolate z-0 h-72 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" />
      <p className="mt-1.5 text-xs text-slate-500">
        Titik: <span className="font-mono font-semibold text-slate-800">{formatPoint(lat, lng)}</span>
        {editable && ' · Klik peta di pintu masuk atau parkiran, lalu geser bila perlu.'}
      </p>
      {editable && (
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              applyTyped();
            }}
            placeholder="Atau tempel koordinat: -5.45000, 105.26000"
            aria-label="Koordinat"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#286EF2] focus:outline-none"
          />
          <button type="button" onClick={applyTyped} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#286EF2] hover:bg-blue-50">
            Pakai
          </button>
        </div>
      )}
      {typedError && <p className="mt-1 text-xs font-medium text-rose-600">{typedError}</p>}
    </div>
  );
}
