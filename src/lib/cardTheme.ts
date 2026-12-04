// Urutan warna kartu ringkasan, sama dengan kartu Dasbor: biru, hijau, oranye, ungu.
export type CardTheme = { gradient: string; iconBg: string; accent: string };

// Kartu dipakai berurutan, jadi deretan 3 kartu tidak memakai ungu.
// Merah (indeks 4) dipakai khusus untuk status ditolak.
export const CARD_THEMES: CardTheme[] = [
  { gradient: 'bg-gradient-to-br from-[#8FD3FA] via-[#A9DFFB] to-[#C6EEFF]', iconBg: '#1B7FC4', accent: '#1B6FA8' },
  { gradient: 'bg-gradient-to-br from-[#7EE3A4] via-[#B4EFA0] to-[#D8F79E]', iconBg: '#12956A', accent: '#11805A' },
  { gradient: 'bg-gradient-to-br from-[#FFA66E] via-[#FFC283] to-[#FFE49C]', iconBg: '#E0701E', accent: '#B45309' },
  { gradient: 'bg-gradient-to-br from-[#C49CF2] via-[#DDA6EE] to-[#F6C6EC]', iconBg: '#7C4DC2', accent: '#6B3FB0' },
  { gradient: 'bg-gradient-to-br from-[#FF9A9A] via-[#FFB4AE] to-[#FFD9D2]', iconBg: '#DC2626', accent: '#B91C1C' },
];

export const cardTheme = (index: number) => CARD_THEMES[index % CARD_THEMES.length];
