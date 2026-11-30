import type { NavGroup } from '@/types/roles';

/** Dasbor untuk staf tanpa akses transaksi: hanya pintasan ke menu yang diizinkan. */
export default function StaffHome({ groups, onSelect }: { groups: NavGroup[]; onSelect: (id: string) => void }) {
  const shortcuts = groups
    .filter((group) => group.id !== 'mo-dash')
    .flatMap((group) =>
      group.items.length
        ? group.items.map((item) => ({ id: item.id, label: item.label }))
        : [{ id: group.id, label: group.title }]
    );

  return (
    <>
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Dasbor</h1>
        <p className="text-sm text-slate-500">Menu yang bisa kamu kerjakan, sesuai hak akses dari Manajer.</p>
      </div>
      {shortcuts.length === 0 ? (
        <p className="rounded-3xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-400">
          Belum ada hak akses. Hubungi Manajer.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className="rounded-3xl border border-slate-200/80 bg-white p-5 text-left text-sm font-bold text-slate-800 shadow-card hover:border-[#286EF2] hover:text-[#286EF2]"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
