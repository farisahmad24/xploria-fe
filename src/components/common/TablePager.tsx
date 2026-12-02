import { useState } from 'react';

const PAGE_SIZES = [5, 10, 20] as const;

type PagerProps = {
  total: number;
  /** Jumlah baris per halaman; 0 berarti semua. */
  size: number;
  page: number;
  pages: number;
  onSize: (size: number) => void;
  onPage: (page: number) => void;
};

/**
 * Membagi data tabel per halaman. Nomor baris = `start + index + 1`.
 * Isi `filterKey` dengan nilai filter agar kembali ke halaman 1 saat filter berubah.
 */
export function useTablePager<T>(list: T[], filterKey = '', initialSize = 10) {
  const [size, setSize] = useState(initialSize);
  const [page, setPage] = useState(1);
  const [lastKey, setLastKey] = useState(filterKey);

  if (lastKey !== filterKey) {
    setLastKey(filterKey);
    setPage(1);
  }

  const pages = size === 0 ? 1 : Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const pager: PagerProps = {
    total: list.length,
    size,
    page: current,
    pages,
    onSize: (next) => {
      setSize(next);
      setPage(1);
    },
    onPage: setPage,
  };

  return { rows: size === 0 ? list : list.slice(start, start + size), start, pager };
}

const buttonClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';

/** Pilihan jumlah data, diletakkan di atas tabel bersama pencarian dan filter. */
export function TableSize({ size, onSize }: PagerProps) {
  return (
    <label className="flex w-fit shrink-0 items-center gap-2 whitespace-nowrap text-xs font-semibold text-slate-500 print:hidden">
      Tampilkan
      <select
        value={size}
        onChange={(e) => onSize(Number(e.target.value))}
        aria-label="Jumlah data per halaman"
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700 focus:border-[#286EF2] focus:outline-none"
      >
        {PAGE_SIZES.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
        <option value={0}>Semua</option>
      </select>
      data
    </label>
  );
}

/** Keterangan halaman dan tombol pindah halaman, diletakkan di bawah tabel. */
export default function TablePager({ total, size, page, pages, onPage }: PagerProps) {
  const first = total === 0 ? 0 : (page - 1) * size + 1;
  const last = size === 0 ? total : Math.min(page * size, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 print:hidden">
      <span>
        {first}–{last} dari <strong className="text-slate-800">{total}</strong> data
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} className={buttonClass}>
            Sebelumnya
          </button>
          <span className="whitespace-nowrap">Halaman {page} dari {pages}</span>
          <button type="button" disabled={page === pages} onClick={() => onPage(page + 1)} className={buttonClass}>
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
