// Data demo dihitung relatif terhadap hari ini supaya "hari ini" dan "mendatang" tidak basi.

/** Tanggal pada `offset` hari dari hari ini, pada jam tertentu. */
export function demoDay(offset: number, hour = 9, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function demoIso(offset: number) {
  const date = demoDay(offset);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

export function demoLabel(offset: number) {
  return demoDay(offset).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}
