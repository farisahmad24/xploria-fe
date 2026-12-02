// Data contoh akun demo. Rekening di bawah palsu.
import { demoDay } from '@/data/demoClock';
import type { OnlineActivation, OnlineRules } from '@/lib/onlineSales';

export const initialOnlineRules: OnlineRules = { validityDays: 3, refundable: true };

export const initialOnlineActivation: OnlineActivation = {
  accountId: 'demo',
  destinationName: 'Pantai Xploria Indah',
  bankName: 'Bank Contoh',
  accountNumber: '0000123456',
  accountHolder: 'Manajer Wisata 1',
  proofFileName: 'buku-tabungan-contoh.jpg',
  status: 'active',
  submittedAt: demoDay(-30).toISOString(),
};
