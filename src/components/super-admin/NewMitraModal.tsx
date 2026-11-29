import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { OPERATOR_TYPES, getDocumentList } from '@/lib/mitraRegistration';
import type { DocumentKey, MitraRegistration, OperatorType } from '@/types/mitraRegistration';
import type { MitraCategory } from '@/types/superAdmin';

type Template = {
  destinationName: string;
  category: MitraCategory;
  city: string;
  district: string;
  village: string;
  address: string;
  lat: string;
  lng: string;
  operatorType: OperatorType;
  operatorName: string;
  fullName: string;
  position: string;
};

// Tempat karangan yang belum ada di daftar.
const TEMPLATES: Template[] = [
  {
    destinationName: 'Pulau Pasir Timbul',
    category: 'Pantai & Bahari',
    city: 'Kabupaten Pesisir Barat',
    district: 'Pesisir Tengah',
    village: 'Rawas',
    address: 'Jl. Dermaga Nelayan No. 3',
    lat: '-5.1932',
    lng: '103.9312',
    operatorType: 'pokdarwis',
    operatorName: 'Pokdarwis Pasir Timbul',
    fullName: 'Nur Hidayah',
    position: 'Ketua',
  },
  {
    destinationName: 'Museum Rumah Panggung',
    category: 'Budaya & Sejarah',
    city: 'Kabupaten Way Kanan',
    district: 'Blambangan Umpu',
    village: 'Umpu Kencana',
    address: 'Jl. Balai Adat No. 9',
    lat: '-4.5021',
    lng: '104.5528',
    operatorType: 'pemerintah',
    operatorName: 'UPTD Kebudayaan Way Kanan',
    fullName: 'Hendra Saputra',
    position: 'Kepala UPTD',
  },
  {
    destinationName: 'Agrowisata Kopi Bukit Sari',
    category: 'Agrowisata & Edukasi',
    city: 'Kabupaten Tulang Bawang Barat',
    district: 'Tumijajar',
    village: 'Daya Asri',
    address: 'Jl. Kebun Kopi No. 17',
    lat: '-4.4519',
    lng: '105.0521',
    operatorType: 'badan_usaha',
    operatorName: 'Koperasi Tani Bukit Sari',
    fullName: 'Wawan Gunawan',
    position: 'Ketua Koperasi',
  },
];

const buildRegistration = (template: Template): MitraRegistration => {
  const stamp = String(Date.now());
  const documents = Object.fromEntries(
    getDocumentList(template.operatorType)
      .filter((doc) => doc.required)
      .map((doc) => [doc.key, { name: `${doc.key}.pdf`, size: 250_000, type: 'application/pdf' }])
  ) as Partial<Record<DocumentKey, { name: string; size: number; type: string }>>;

  return {
    ...template,
    id: `MITRA-SIM-${stamp.slice(-6)}`,
    email: `simulasi.${stamp.slice(-6)}@contoh.id`,
    whatsapp: '081200000099',
    province: 'Lampung',
    landmark: '',
    placeId: '',
    nik: '1801010101900099',
    nibNumber: '0220108800099',
    npwpNumber: '012345600000099',
    status: 'PENDING',
    submittedAt: new Date().toISOString(),
    documents,
    photos: [{ name: 'foto-lokasi-1.jpg', size: 700_000, type: 'image/jpeg' }],
  };
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (registration: MitraRegistration) => void;
};

/** Membuat pengajuan contoh berstatus PENDING untuk mencoba alur verifikasi. */
export function NewMitraModal({ isOpen, onClose, onSubmit }: Props) {
  const [selected, setSelected] = useState(0);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label="Simulasi pendaftaran" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-900">Simulasi Pendaftaran Baru</h3>
            <p className="text-xs text-slate-500">Pilih contoh pengajuan yang akan masuk antrean verifikasi.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {TEMPLATES.map((template, index) => (
            <button
              key={template.destinationName}
              type="button"
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              className={`w-full rounded-2xl border p-3 text-left ${
                selected === index ? 'border-[#286EF2] bg-blue-50/70' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-bold text-slate-800">{template.destinationName}</p>
              <p className="text-xs text-slate-500">
                {template.city} · {OPERATOR_TYPES[template.operatorType].label}
              </p>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            onSubmit(buildRegistration(TEMPLATES[selected]));
            onClose();
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#286EF2] py-3 text-sm font-bold text-white hover:bg-blue-600"
        >
          <Plus className="h-4 w-4" />
          Simulasikan Pendaftaran
        </button>
      </div>
    </div>
  );
}

export default NewMitraModal;
