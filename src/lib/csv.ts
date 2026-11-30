/** Nilai yang diawali = + - @ diberi tanda kutip agar tidak dijalankan sebagai rumus. */
const csvCell = (value: string | number) => {
  const text = String(value);
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) && text !== '-' ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Titik koma dan BOM agar langsung terbaca di Excel berbahasa Indonesia. */
export function downloadCsv(rows: (string | number)[][], fileName: string) {
  const content = '﻿' + rows.map((row) => row.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
