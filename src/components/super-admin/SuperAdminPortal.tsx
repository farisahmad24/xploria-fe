import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  addAuditLogEntry,
  addSimulatedMitra,
  saveReview,
  useAuditLogs,
  useMitraList,
  type MitraReview,
} from '@/lib/mitraRegistration';
import { MitraAccount, AuditLogEntry, SuperAdminTab } from '../../types/superAdmin';
import { SuperAdminLayout } from './SuperAdminLayout';
import { MitraValidationView } from './MitraValidationView';
import { AuditLogView } from './AuditLogView';
import { MitraInspectionPage } from './MitraInspectionPage';
import { NewMitraModal } from './NewMitraModal';
import BugReportsAdminView from '@/components/bug-report/BugReportsAdminView';
import ProfilePage from '@/components/profile/ProfilePage';
import { useBugReports } from '@/lib/bugReports';
import { useSessionProfile } from '@/lib/profile';

interface SuperAdminPortalProps {
  onLogout: () => void;
}

export const SuperAdminPortal: React.FC<SuperAdminPortalProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<SuperAdminTab>('validasi-mitra');
  const mitraList = useMitraList();
  const auditLogs = useAuditLogs();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedMitra = mitraList.find((m) => m.id === selectedId) ?? null;
  const [isNewMitraModalOpen, setIsNewMitraModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Pindah menu selalu menutup halaman pemeriksaan
  const selectTab = (tab: SuperAdminTab) => {
    setSelectedId(null);
    setActiveTab(tab);
  };

  const inspectMitra = (mitra: MitraAccount) => {
    setSelectedId(mitra.id);
    window.scrollTo({ top: 0 });
  };

  // Jumlah mitra berstatus PENDING
  const pendingCount = mitraList.filter((m) => m.status === 'PENDING').length;

  // Laporan bug yang belum selesai (Menunggu + Diproses)
  const bugReports = useBugReports();
  const openBugCount = bugReports.filter((r) => r.status !== 'done').length;

  // Current logged in Super Admin identity (dari profil tersimpan)
  const sessionProfile = useSessionProfile('superadmin');
  const currentAdmin = {
    id: 'SA-001',
    name: sessionProfile.userName,
    email: sessionProfile.email,
  };

  // Helper untuk menambah entri audit log baru
  const addAuditLog = (
    actionType: AuditLogEntry['actionType'],
    mitra: MitraAccount,
    previousStatus: MitraAccount['status'] | undefined,
    newStatus: MitraAccount['status'],
    reason: string,
    details?: string
  ) => {
    addAuditLogEntry({
      id: `LOG-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      executorId: currentAdmin.id,
      executorName: currentAdmin.name,
      executorEmail: currentAdmin.email,
      actionType,
      mitraId: mitra.id,
      mitraName: mitra.destinationName,
      previousStatus,
      newStatus,
      reason,
      details,
    });
  };

  // Menyimpan keputusan atas satu mitra beserta jejak auditnya
  const decide = (
    mitraId: string,
    actionType: AuditLogEntry['actionType'],
    review: Omit<MitraReview, 'reviewedAt' | 'reviewedBy'>,
    reason: string,
    details: string,
    successMessage: (name: string) => string
  ) => {
    const target = mitraList.find((m) => m.id === mitraId);
    if (!target) return;

    const saved = saveReview(mitraId, {
      ...review,
      reviewedAt: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
      reviewedBy: currentAdmin.name,
    });
    if (!saved) {
      showToast('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.');
      return;
    }
    addAuditLog(actionType, target, target.status, review.status, reason, details);
    showToast(successMessage(target.destinationName));
  };

  // Aksi 1: Setujui & Aktifkan Mitra
  const handleApproveMitra = (mitraId: string) =>
    decide(
      mitraId,
      'APPROVE',
      { status: 'ACTIVE' },
      'Persetujuan & Pengaktifan Akun Mitra',
      'Dokumen telah diperiksa dan dinyatakan memenuhi syarat operasional Xploria.',
      (name) => `Mitra "${name}" berhasil disetujui & diaktifkan.`
    );

  // Aksi 2: Tolak Pendaftaran Mitra
  const handleRejectMitra = (mitraId: string, reason: string, notes?: string) =>
    decide(
      mitraId,
      'REJECT',
      { status: 'REJECTED', rejectionReason: reason, rejectionNote: notes },
      `Penolakan Berkas: ${reason}`,
      notes ? `Catatan wajib revisi untuk mitra: "${notes}"` : 'Dokumen tidak memenuhi kelayakan legalitas.',
      (name) => `Pendaftaran mitra "${name}" telah ditolak & berkas dikembalikan.`
    );

  // Aksi 3: Bekukan Akun Mitra (Suspend)
  const handleSuspendMitra = (mitraId: string, reason: string) =>
    decide(
      mitraId,
      'SUSPEND',
      { status: 'SUSPENDED', suspensionReason: reason },
      `Pembekuan Akun Operasional: ${reason}`,
      'Akses loket dan Dasbor sementara ditangguhkan atas wewenang Super Admin.',
      (name) => `Akun mitra "${name}" telah dibekukan.`
    );

  // Aksi 4: Aktifkan Kembali Akun (Reactivate)
  const handleReactivateMitra = (mitraId: string) =>
    decide(
      mitraId,
      'REACTIVATE',
      { status: 'ACTIVE' },
      'Pemulihan Status Akun Mitra Aktif',
      'Pembekuan dicabut setelah Manajer menyelesaikan verifikasi lanjutan.',
      (name) => `Akun mitra "${name}" berhasil dipulihkan & aktif kembali.`
    );

  // Aksi 5: Simulasi Pendaftaran Mitra Baru
  const handleAddMitra = (newMitra: MitraAccount) => {
    if (!addSimulatedMitra(newMitra)) {
      showToast('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.');
      return;
    }
    addAuditLog(
      'REGISTER',
      newMitra,
      undefined,
      'PENDING',
      'Pendaftaran Calon Mitra Wisata Baru',
      `Manajer ${newMitra.pic.fullName} mendaftarkan ${newMitra.destinationName} ke dalam antrean verifikasi legalitas.`
    );
  };

  return (
    <SuperAdminLayout
      activeTab={activeTab}
      onSelectTab={selectTab}
      pendingCount={pendingCount}
      openBugCount={openBugCount}
      profile={sessionProfile}
      onOpenProfile={() => selectTab('profil')}
      onLogout={onLogout}
    >
      {/* Tampilan 1: Validasi Mitra Wisata. Daftar hanya disembunyikan agar filternya tidak hilang. */}
      {activeTab === 'validasi-mitra' && (
        <>
          <div className={selectedMitra ? 'hidden' : undefined}>
            <MitraValidationView
              mitraList={mitraList}
              onInspectMitra={inspectMitra}
              onOpenSimulationModal={() => setIsNewMitraModalOpen(true)}
            />
          </div>
          {selectedMitra && (
            <MitraInspectionPage
              key={selectedMitra.id}
              mitra={selectedMitra}
              onBack={() => setSelectedId(null)}
              onApprove={handleApproveMitra}
              onReject={handleRejectMitra}
              onSuspend={handleSuspendMitra}
              onReactivate={handleReactivateMitra}
            />
          )}
        </>
      )}

      {/* Tampilan 2: Audit Log Sistem */}
      {activeTab === 'audit-log' && <AuditLogView auditLogs={auditLogs} />}

      {/* Tampilan 3: Laporan Bug dari Admin, Kasir, dan Manajer */}
      {activeTab === 'laporan-bug' && <BugReportsAdminView onToast={showToast} />}

      {/* Tampilan 4: Profil Saya */}
      {activeTab === 'profil' && <ProfilePage role="superadmin" onToast={showToast} />}

      {/* Modal Simulasi Pendaftaran Mitra Baru */}
      <NewMitraModal
        isOpen={isNewMitraModalOpen}
        onClose={() => setIsNewMitraModalOpen(false)}
        onSubmit={handleAddMitra}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-slate-900/95 px-5 py-3 text-sm font-medium text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md transition-all duration-300 animate-fadeIn"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </SuperAdminLayout>
  );
};
export default SuperAdminPortal;
