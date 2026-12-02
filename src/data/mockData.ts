import { demoIso, demoLabel } from '@/data/demoClock';
import type {
  DestinationInfo,
  OperationalExpense,
  RevenueShareConfig,
  VisitorReview,
} from '@/types/roles';

export const initialRevenueShare: RevenueShareConfig = {
  basis: 'kotor',
  recipients: [
    { id: 'rs-1', entity: 'Manajer Desa Wisata (BUMDes)', sharePercentage: 40 },
    { id: 'rs-2', entity: 'Manajemen Operasional Wisata', sharePercentage: 35 },
    { id: 'rs-3', entity: 'Dana Pemeliharaan & Konservasi', sharePercentage: 15 },
    { id: 'rs-4', entity: 'Kas Pemberdayaan Warga Lokal', sharePercentage: 10 },
  ],
  transfers: {},
};

/** Pengeluaran rutin bulan-bulan sebelumnya, agar laporan tahunan terisi dan tetap berlaba. */
const monthlyExpenses: OperationalExpense[] = Array.from({ length: 11 }, (_, i) => i + 1).flatMap((month) =>
  (
    [
      ['Gaji & Honor Staf', 'Honor petugas kebersihan & keamanan', 750000, 0],
      ['Listrik & Utilitas', 'Tagihan listrik pantai dan pos tiket', 350000, 4],
      ['Kebersihan & Lingkungan', 'Perlengkapan kebersihan', 150000, 9],
    ] as const
  ).map(([category, description, amount, shift], n) => {
    const offset = -(month * 30 + 3 + shift);
    return {
      id: `exp-m${month}-${n}`,
      category,
      description,
      amount,
      date: demoLabel(offset),
      isoDate: demoIso(offset),
      approvedBy: 'Manajer Wisata 1',
    };
  })
);

export const initialOperationalExpenses: OperationalExpense[] = [
  {
    id: 'exp-1',
    category: 'Gaji & Honor Staf',
    description: 'Honor petugas kebersihan & keamanan loket minggu ke-1',
    amount: 750000,
    date: demoLabel(-3),
    isoDate: demoIso(-3),
    approvedBy: 'Manajer Wisata 1',
  },
  {
    id: 'exp-2',
    category: 'Listrik & Utilitas',
    description: 'Tagihan PLN penerangan pantai dan pos tiket',
    amount: 350000,
    date: demoLabel(-8),
    isoDate: demoIso(-8),
    approvedBy: 'Manajer Wisata 1',
  },
  {
    id: 'exp-3',
    category: 'Kebersihan & Lingkungan',
    description: 'Pengadaan tempat sampah organik dan kantong daur ulang',
    amount: 150000,
    date: demoLabel(-15),
    isoDate: demoIso(-15),
    approvedBy: 'Admin Wisata 1',
  },
  {
    id: 'exp-4',
    category: 'Pemeliharaan Wahana',
    description: 'Servis pelampung safety & gazebo dermaga pantai',
    amount: 250000,
    date: demoLabel(-22),
    isoDate: demoIso(-22),
    approvedBy: 'Admin Wisata 1',
  },
  ...monthlyExpenses,
];

export const initialDestinationInfo: DestinationInfo = {
  // 1. Gambar (bisa lebih dari 1)
  images: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80',
  ],
  // 2. Nama Tempat
  name: 'Pantai Xploria Indah',
  tagline: 'Pesona Bahari Tropis & Konservasi Terumbu Karang',
  // 3. Lokasi
  location: 'Jl. Bahari Nusantara No. 88, Desa Wisata Karang Indah, Malang, Jawa Timur',
  // 4. Jam Operasional
  openHours: 'Setiap Hari: 07:00 - 18:00 WIB (Gate ditutup 17.30 WIB)',
  // 5. Deskripsi
  description:
    'Destinasi wisata pesisir unggulan dengan panorama pasir putih halus, air laut turquoise, serta fasilitas lengkap rekreasi keluarga. Dilengkapi spot snorkeling, gazebo teduh di tepi pantai, dan pusat kuliner hidangan laut segar khas nusantara.',
  // 6. Himbauan / Informasi Penting (Jika Ada)
  importantNotice:
    'Seluruh pengunjung wajib mengenakan pelampung keselamatan saat bermain wahana air. Dilarang membawa botol kaca dan sampah plastik ke bibir pantai demi kelestarian ekosistem terumbu karang.',
  // 7. Fasilitas
  facilities: [
    'Gazebo Pantai & Tempat Santai',
    'Pusat Snorkeling & Penyewaan Alat',
    'Spot Foto Sunset Dermaga',
    'Musholla & Ruang Ganti Bersih',
    'Sentra Kuliner Makanan Laut',
    'Area Parkir Luas & Keamanan 24 Jam',
    'Pos Medis & Lifeguard Siaga',
  ],
  // 8. Kontak Manajer
  contactPhone: '+62 812-3456-7890 / (021) 7890-4321',
  contactEmail: 'info@xploria.id',
  managerContact: 'Manajer Wisata 1 (Manajer Operasional Wisata - 0812-9876-5432)',
  // 9. Pilihan tiket (harga terendah/penawaran terbaik)
  lowestTicketPrice: 15000,
  bestOffer: 'Mulai dari Rp 15.000 / orang (Diskon 10% untuk Paket Keluarga Bahari)',
  // 10. Rating
  rating: 4.9,
  totalReviews: 128,
  // 11. Prediksi Kepadatan
  crowdPrediction: 'Rendah (Pagi: 07.00 - 10.00) • Sedang (Siang: 10.00 - 14.00) • Padat / Ramai (Sore: 14.00 - 17.30)',
  // 12. Rekomendasi
  recommendation:
    'Waktu terbaik berkunjung pukul 15.30 WIB untuk menikmati panorama matahari terbenam (sunset) dan wahana snorkeling air jernih.',
  rules: [
    'Wajib menunjukkan tiket resmi di pintu masuk',
    'Dilarang merusak terumbu karang & biota laut',
    'Buang sampah pada tempat yang disediakan',
    'Anak-anak wajib didampingi saat berenang di tepi laut',
  ],
};

export const initialReviews: VisitorReview[] = [
  {
    id: 'rev-1',
    userName: 'Rendra Pratama',
    rating: 5,
    date: demoLabel(-1),
    ticketCode: `TK-${demoIso(-1).replace(/-/g, '')}`,
    comment:
      'Pantainya sangat bersih dan fasilitas gazebonya nyaman sekali! Sistem tiket QR-nya juga sangat cepat, tidak perlu antre panjang di pintu masuk.',
    reply: {
      author: 'Manajer Wisata 1',
      role: 'Manager Operasional',
      message:
        'Terima kasih banyak atas kunjungannya Mas Rendra! Senang mendengar liburan keluarga Anda menyenangkan di Xploria.',
      date: demoLabel(-1),
    },
  },
  {
    id: 'rev-2',
    userName: 'Citra Dewi Kusuma',
    rating: 4,
    date: demoLabel(-3),
    ticketCode: `TK-${demoIso(-3).replace(/-/g, '')}`,
    comment:
      'Pemandangan sunset dari dermaga luar biasa indahnya. Saran saya mohon ditambah penunjuk arah ke toilet di area barat pantai.',
    reply: {
      author: 'Admin Wisata 1',
      role: 'Admin Manajer',
      message:
        'Terima kasih atas saran berharga Mbak Citra. Tim kami sedang memasang papan petunjuk arah tambahan di zona barat minggu ini.',
      date: demoLabel(-1),
    },
  },
  {
    id: 'rev-3',
    userName: 'Michael Anderson',
    rating: 5,
    date: demoLabel(-5),
    ticketCode: `TK-${demoIso(-5).replace(/-/g, '')}`,
    comment:
      'Amazing experience! The coral reefs are pristine and the local guide was very knowledgeable and friendly. Highly recommended!',
  },
  {
    id: 'rev-4',
    userName: 'Anisa Maharani',
    rating: 4,
    date: demoLabel(-7),
    ticketCode: `TK-${demoIso(-7).replace(/-/g, '')}`,
    comment:
      'Paket keluarga sangat hemat dan pas. Anak-anak sangat menikmati pantai. Hanya saja saat jam makan siang food court cukup ramai.',
  },
  {
    id: 'rev-5',
    userName: 'Bambang Sudiro',
    rating: 3,
    date: demoLabel(-9),
    ticketCode: `TK-${demoIso(-9).replace(/-/g, '')}`,
    comment:
      'Pemandangan alam pantai luar biasa indah. Namun saat jam sibuk akhir pekan antrean di toilet umum dan mushola cukup panjang. Perlu penambahan fasilitas sanitasi.',
    reply: {
      author: 'Admin Wisata 1',
      role: 'Admin Manajer',
      message:
        'Terima kasih banyak atas evaluasinya Pak Bambang. Kami sedang menjadwalkan pembangunan fasilitas bilas dan toilet tambahan di sisi timur pantai.',
      date: demoLabel(-1),
    },
  },
  {
    id: 'rev-6',
    userName: 'Dewi Anggraini',
    rating: 3,
    date: demoLabel(-11),
    ticketCode: `TK-${demoIso(-11).replace(/-/g, '')}`,
    comment:
      'Spot foto pantai sangat estetik untuk konten media sosial. Sayangnya debit air bilas air tawar agak mengecil saat sore hari setelah pengunjung ramai.',
  },
  {
    id: 'rev-7',
    userName: 'Hendra Gunawan',
    rating: 3,
    date: demoLabel(-13),
    ticketCode: `TK-${demoIso(-13).replace(/-/g, '')}`,
    comment:
      'Secara keseluruhan tempat wisata tertata rapi. Hanya saja kapasitas kantong parkir kendaraan roda empat perlu diperluas agar tidak macet di gerbang masuk.',
  },
];

