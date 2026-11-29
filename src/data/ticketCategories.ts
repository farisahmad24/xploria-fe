import type { TicketCategory } from '@/types/ticket';

export const ticketCategories: TicketCategory[] = [
  {
    id: 'dewasa',
    name: 'Dewasa',
    description: 'Akses penuh area pantai dan gazebo',
  },
  {
    id: 'anak',
    name: 'Anak-anak',
    description: 'Usia 3 sampai 12 tahun',
  },
  {
    id: 'keluarga',
    name: 'Paket Keluarga',
    description: 'Berlaku untuk 4 orang, termasuk 1 sesi foto',
  },
  {
    id: 'mancanegara',
    name: 'Wisatawan Mancanegara',
    description: 'Tiket internasional dengan pemandu lokal',
  },
];
