import React, { useState } from 'react';
import {
  addAuditLogEntry,
  addSimulatedRegistration,
  toMitraAccount,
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
import Toast, { useToast } from '@/components/common/Toast';
import BugReportsAdminView from '@/components/bug-report/BugReportsAdminView';
import ProfilePage from '@/components/profile/ProfilePage';
import { useBugReports } from '@/lib/bugReports';
import { useSessionProfile } from '@/lib/profile';
import OnlineActivationsView from '@/components/super-admin/OnlineActivationsView';
import PlacesView from '@/components/super-admin/PlacesView';
import ChangeRequestsView from '@/components/super-admin/ChangeRequestsView';
import RefundsView from '@/components/super-admin/RefundsView';
import { linkApprovedMitra, reviewChangeRequest, useChangeRequests } from '@/lib/places';
import { useRefunds } from '@/lib/refunds';
import type { ChangeRequest } from '@/types/place';
import type { MitraRegistration } from '@/types/mitraRegistration';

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
  const { toast, showToast } = useToast();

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
  const pendingChangeCount = useChangeRequests().filter((r) => r.status === 'pending').length;
  const pendingRefundCount = useRefunds().filter((r) => r.status === 'failed').length;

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
    // Mitra yang disetujui langsung terhubung ke tempatnya.
    if (actionType === 'APPROVE' && !linkApprovedMitra(target.registration)) {
      showToast('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.', 'error');
      return;
    }

    const saved = saveReview(mitraId, {
      ...review,
      reviewedAt: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
      reviewedBy: currentAdmin.name,
    });
    if (!saved) {
      showToast('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.', 'error');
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

  // Keputusan atas pengajuan perubahan data resmi tempat
  const handleChangeDecision = (request: ChangeRequest, status: 'approved' | 'rejected', note: string) => {
    if (!reviewChangeRequest(request.id, status, note)) {
      showToast('Pengajuan gagal diproses.', 'error');
      return;
    }
    const approved = status === 'approved';
    addAuditLogEntry({
      id: `LOG-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      executorId: currentAdmin.id,
      executorName: currentAdmin.name,
      executorEmail: currentAdmin.email,
      actionType: approved ? 'CHANGE_APPROVE' : 'CHANGE_REJECT',
      mitraId: request.placeId,
      mitraName: request.before.name,
      reason: approved ? 'Perubahan data tempat disetujui' : `Perubahan data ditolak: ${note}`,
      details: `Pengajuan ${request.id} oleh ${request.requesterName}. Alasan pengaju: ${request.reason}`,
    });
    showToast(`Perubahan data "${request.before.name}" ${approved ? 'disetujui' : 'ditolak'}.`);
  };

  // Aksi 5: Simulasi Pendaftaran Mitra Baru
  const handleAddMitra = (registration: MitraRegistration) => {
    if (!addSimulatedRegistration(registration)) {
      showToast('Gagal menyimpan. Penyimpanan browser penuh atau diblokir.', 'error');
      return;
    }
    const newMitra = toMitraAccount(registration);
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
      pendingChangeCount={pendingChangeCount}
      pendingRefundCount={pendingRefundCount}
      mitraList={mitraList}
      onOpenMitra={(mitra) => {
        setActiveTab('validasi-mitra');
        inspectMitra(mitra);
      }}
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

      {activeTab === 'tempat-wisata' && <PlacesView mitraList={mitraList} onToast={showToast} />}
      {activeTab === 'perubahan-data' && <ChangeRequestsView onDecide={handleChangeDecision} />}
      {activeTab === 'refund' && <RefundsView adminName={currentAdmin.name} onToast={showToast} />}

      {/* Verifikasi rekening penjualan online */}
      {activeTab === 'aktivasi-online' && <OnlineActivationsView onToast={showToast} />}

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
      <Toast toast={toast} />
    </SuperAdminLayout>
  );
};
export default SuperAdminPortal;
