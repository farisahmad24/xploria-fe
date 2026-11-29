import { demoDay, demoIso } from '@/data/demoClock';
import { seedBookings } from '@/data/seedBookings';
import { generateCloseOrderRecap, toIsoDate } from '@/lib/bookings';
import type { CloseOrderRecap } from '@/types/ticket';

// Rekap dua hari terakhir, dihitung dari transaksi demo yang sama.
export const initialCloseOrderRecaps: CloseOrderRecap[] = [-1, -2].map((offset) => {
  const day = demoIso(offset);
  const paid = seedBookings.filter(
    (booking) => booking.channel === 'loket' && toIsoDate(new Date(booking.createdAt)) === day
  );
  return {
    ...generateCloseOrderRecap(paid, 'Kasir Wisata 1', '07:30 WIB', demoDay(offset, 17)),
    id: `RCP-${day.replace(/-/g, '')}-01`,
  };
});
