import { useEffect, useMemo, useState } from 'react';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Toast, { useToast } from '@/components/common/Toast';
import Header from '@/components/dashboard/Header';
import Sidebar from '@/components/dashboard/Sidebar';
import StatCard from '@/components/dashboard/StatCard';
import ActivityChart from '@/components/dashboard/ActivityChart';
import MiniCalendar from '@/components/dashboard/MiniCalendar';
import RecentActivities from '@/components/dashboard/RecentActivities';
import DailyRecapView from '@/components/dashboard/DailyRecapView';
import TicketsPage from '@/components/tickets/TicketsPage';
import OnlineSalesView from '@/components/tickets/OnlineSalesView';
import TicketCategoriesView from '@/components/tickets/TicketCategoriesView';
import ReportsView from '@/components/reports/ReportsView';
import DestinationProfileView from '@/components/destination/DestinationProfileView';
import ReviewsView from '@/components/reviews/ReviewsView';
import StaffManagementView from '@/components/staff/StaffManagementView';
import BookingCalendarView from '@/components/calendar/BookingCalendarView';
import LoginPage from '@/components/auth/LoginPage';
import MitraRegistrationPage from '@/components/auth/MitraRegistrationPage';
import MitraStatusPage from '@/components/auth/MitraStatusPage';
import StaffGatewayPage from '@/components/auth/StaffGatewayPage';
import StaffHome from '@/components/dashboard/StaffHome';
import SuperAdminPortal from '@/components/super-admin/SuperAdminPortal';
import ProfilePage from '@/components/profile/ProfilePage';
import BugReportPage from '@/components/bug-report/BugReportPage';
import {
  endMitraSession,
  endStaffSession,
  readMitraAccountInfo,
  startMitraSession,
  useSessionProfile,
} from '@/lib/profile';
import { allowedMenus, navigationFor } from '@/lib/staff';
import { beginStaffSession, useCurrentStaff } from '@/lib/staffSession';
import type { AccessKey } from '@/types/staff';
import { findRegistrationByEmail } from '@/lib/mitraRegistration';
import {
  formatLocation,
  linkApprovedMitra,
  savePlace,
  submitChangeRequest,
  toOfficial,
  useChangeRequests,
  useOwnPlace,
} from '@/lib/places';

import { destinationStore, expenseStore, reviewStore, shareStore } from '@/lib/accountData';
import { buildCategoryStats, buildDashboardStats } from '@/lib/stats';
import {
  readBookings,
  saveBookings,
  saveCategories,
  saveTicketTypes,
  useBookings,
  useCategories,
  useTicketTypes,
} from '@/lib/ticketing';
import { BUG_NAV_ID, PROFILE_NAV_ID, roleProfiles } from '@/data/rolesNavData';
import {
  buildActivityItems,
  createBooking,
  ticketPrice,
  toIsoDate,
  validateTicketCode,
} from '@/lib/bookings';
import type { UserRole } from '@/types/roles';
import type { Booking, BookingDraft, ValidationResult } from '@/types/ticket';

const ROLE_STORAGE_KEY = 'ePloria_active_role';
const NO_ACCESS: AccessKey[] = [];

function App() {
  // State Login Dummy: check localStorage or start as null (LoginPage)
  const [currentRole, setCurrentRole] = useState<UserRole | null>(() => {
    const saved = localStorage.getItem(ROLE_STORAGE_KEY);
    if (saved === 'Manajer' || saved === 'admin' || saved === 'kasir' || saved === 'superadmin') {
      return saved as UserRole;
    }
    return null;
  });

  const [activeNav, setActiveNav] = useState<string>(() => {
    const saved = localStorage.getItem(ROLE_STORAGE_KEY);
    if (saved === 'Manajer' || saved === 'admin' || saved === 'kasir') return 'mo-dash';
    if (saved === 'superadmin') return 'validasi-mitra';
    return 'mo-dash';
  });

  // Tampilan sebelum login: halaman masuk, form pengajuan mitra, atau status pengajuan
  // `email` pada 'register' diisi saat ajukan ulang, agar form terisi data sebelumnya.
  const [authView, setAuthView] = useState<
    | { page: 'login' }
    | { page: 'register'; email?: string }
    | { page: 'status'; email: string }
    | { page: 'staff'; email: string }
  >({ page: 'login' });

  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const { toast, showToast } = useToast();
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Core Data States
  const bookings = useBookings();
  const categories = useCategories();
  const tickets = useTicketTypes();
  const expenses = expenseStore.use();
  const revenueShares = shareStore.use();
  const storedDestination = destinationStore.use();
  // Nama dan lokasi mengikuti data resmi tempat, bukan isian profil.
  const ownPlace = useOwnPlace();
  const destinationInfo = useMemo(
    () =>
      ownPlace
        ? { ...storedDestination, name: ownPlace.name, location: formatLocation(ownPlace) }
        : storedDestination,
    [storedDestination, ownPlace]
  );
  const changeRequests = useChangeRequests();
  const placeChange = changeRequests.find((item) => item.placeId === ownPlace?.id) ?? null;
  const reviews = reviewStore.use();
  const categoryStats = useMemo(
    () => buildCategoryStats(bookings, tickets, categories),
    [bookings, tickets, categories]
  );

  // Staf: hak akses dibaca langsung dari daftar staf, sehingga perubahan Manajer segera berlaku.
  const isStaff = currentRole === 'admin' || currentRole === 'kasir';
  const staffRecord = useCurrentStaff(currentRole);
  const access = staffRecord?.access ?? NO_ACCESS;
  const can = (key: AccessKey) => currentRole === 'Manajer' || access.includes(key);
  const seesTransactions = can('loket') || can('laporan');

  // Staf yang dinonaktifkan atau dihapus langsung keluar.
  const revoked = isStaff && staffRecord?.status !== 'active';
  useEffect(() => {
    if (!revoked) return;
    localStorage.removeItem(ROLE_STORAGE_KEY);
    endStaffSession();
    setCurrentRole(null);
    showToast('Akses stafmu sudah tidak aktif.', 'warning');
  }, [revoked, showToast]);

  // Profil sesi (default + perubahan dari modal "Profil Saya")
  const sessionProfile = useSessionProfile(currentRole);

  // Mitra yang sudah disetujui harus terhubung ke tempatnya, termasuk persetujuan lama.
  // Nama destinasi di sesi ikut diperbarui jika perubahan nama sudah disetujui.
  useEffect(() => {
    const mitra = currentRole === 'Manajer' ? readMitraAccountInfo() : null;
    if (!mitra) return;
    const registration = findRegistrationByEmail(mitra.email);
    if (registration && !ownPlace) linkApprovedMitra(registration);
    if (ownPlace && ownPlace.name !== mitra.destinationName) {
      startMitraSession({ ...mitra, destinationName: ownPlace.name });
    }
  }, [currentRole, ownPlace]);

  // Handle Login from LoginPage
  const handleLogin = (role: UserRole) => {
    setCurrentRole(role);
    localStorage.setItem(ROLE_STORAGE_KEY, role);
    setActiveNav(role === 'superadmin' ? 'validasi-mitra' : 'mo-dash');
    showToast(`Berhasil login sebagai ${roleProfiles[role].title}`);
  };

  // Handle Logout to return to LoginPage
  const requestLogout = () => setConfirmLogout(true);
  const handleLogout = () => {
    setConfirmLogout(false);
    localStorage.removeItem(ROLE_STORAGE_KEY);
    endMitraSession();
    endStaffSession();
    setCurrentRole(null);
    setActiveNav('');
    showToast('Anda telah logout dari sesi.', 'info');
  };

  // Handle Navigation Selection
  const handleNavSelect = (id: string) => {
    setActiveNav(id);
  };

  // Buka halaman "Profil Saya" / "Laporkan Bug" sesuai role yang sedang login
  const openProfile = () => {
    setMenuOpen(false);
    if (currentRole && currentRole !== 'superadmin') handleNavSelect(PROFILE_NAV_ID[currentRole]);
  };
  const openBugReport = () => {
    setMenuOpen(false);
    if (currentRole && currentRole !== 'superadmin') handleNavSelect(BUG_NAV_ID[currentRole]);
  };

  const stats = useMemo(() => buildDashboardStats(bookings), [bookings]);

  const activities = useMemo(() => {
    const today = new Date();
    const todayIso = toIsoDate(today);
    const todayBookings = bookings.filter((b) => toIsoDate(new Date(b.createdAt)) === todayIso);
    return buildActivityItems(todayBookings, today);
  }, [bookings]);

  // Handler pemesanan
  const handleCreateBooking = (draft: BookingDraft): Booking => {
    const current = readBookings();
    const booking = createBooking(
      draft,
      tickets,
      current,
      new Date(),
      sessionProfile?.userName ?? 'Kasir Loket'
    );
    const saved = saveBookings([booking, ...current]);
    showToast(saved ? `Tiket #${booking.code} berhasil dipesan!` : 'Gagal menyimpan transaksi di browser ini.', saved ? 'success' : 'error');
    return booking;
  };

  const handleValidateTicket = (code: string): ValidationResult => {
    const { result, bookings: next } = validateTicketCode(readBookings(), code, new Date());
    if (result.kind === 'valid') {
      saveBookings(next);
      showToast(`Tiket valid! ${result.entry.peopleCount} orang dipersilakan masuk.`);
    }
    return result;
  };

  // Review Reply Handler
  const handleReplyReview = (
    reviewId: string,
    replyMessage: string,
    authorName: string,
    authorRole: string
  ) => {
    reviewStore.save(
      reviewStore.read().map((r) =>
        r.id === reviewId
          ? {
            ...r,
            reply: {
              author: authorName,
              role: authorRole,
              message: replyMessage,
              date: new Date().toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }),
            },
          }
          : r
      )
    );
  };

  const logoutDialog = (
    <ConfirmDialog
      open={confirmLogout}
      title="Konfirmasi Logout"
      message="Apakah Anda yakin ingin keluar dari sesi ini?"
      confirmLabel="Keluar Sesi"
      onConfirm={handleLogout}
      onCancel={() => setConfirmLogout(false)}
    />
  );

  // If user is not logged in, render LoginPage / pengajuan mitra
  if (!currentRole) {
    const showLogin = () => setAuthView({ page: 'login' });
    const showStatus = (email: string) => setAuthView({ page: 'status', email });

    return (
      <>
        {authView.page === 'login' && (
          <LoginPage
            onLogin={handleLogin}
            onRegister={() => setAuthView({ page: 'register' })}
            onShowStatus={showStatus}
            onShowStaffGate={(email) => setAuthView({ page: 'staff', email })}
          />
        )}
        {authView.page === 'staff' && (
          <StaffGatewayPage
            email={authView.email}
            onAccept={(record) => {
              handleLogin(beginStaffSession(record, false));
              showLogin();
            }}
            onBackToLogin={showLogin}
            onRegisterMitra={() => setAuthView({ page: 'register' })}
          />
        )}
        {authView.page === 'register' && (
          <MitraRegistrationPage previousEmail={authView.email} onBackToLogin={showLogin} onSubmitted={showStatus} />
        )}
        {authView.page === 'status' && (
          <MitraStatusPage
            email={authView.email}
            onBackToLogin={showLogin}
            onResubmit={() => setAuthView({ page: 'register', email: authView.email })}
          />
        )}
        <Toast toast={toast} />
      </>
    );
  }

  // KHUSUS ROLE SUPER ADMIN: Route & Layout Terisolasi Penuh (ADD-ONLY)
  if (currentRole === 'superadmin') {
    return (
      <>
        <SuperAdminPortal onLogout={requestLogout} />
        {logoutDialog}
        <Toast toast={toast} />
      </>
    );
  }

  // Determine which view to render based on activeNav
  const renderMainContent = () => {
    // Staf hanya bisa membuka menu sesuai hak aksesnya.
    const ownPages = [PROFILE_NAV_ID[currentRole], BUG_NAV_ID[currentRole]];
    if (isStaff && !allowedMenus(access).has(activeNav) && !ownPages.includes(activeNav)) {
      return null;
    }
    if (activeNav === 'mo-dash' && isStaff && !seesTransactions) {
      return <StaffHome groups={navigationFor(currentRole, access).groups} onSelect={handleNavSelect} />;
    }

    // 0. PROFIL SAYA (halaman dalam Dashboard, bukan popup)
    if (activeNav === PROFILE_NAV_ID[currentRole]) {
      return <ProfilePage role={currentRole} onToast={showToast} />;
    }

    // 0b. LAPORKAN BUG (halaman dalam Dashboard, bukan popup)
    if (activeNav === BUG_NAV_ID[currentRole]) {
      return <BugReportPage role={currentRole} onToast={showToast} />;
    }

    // 1. Dashboard VIEWS
    if (
      activeNav === 'mo-dash' ||
      activeNav === 'admin-dash' ||
      activeNav === 'kasir-dash' ||
      activeNav === 'mo-dash-stats' ||
      activeNav === 'admin-dash-stats' ||
      activeNav === 'kasir-dash-stats' ||
      activeNav === 'kasir-dash-overview' ||
      activeNav === 'Dashboard'
    ) {
      return (
        <>
          {/* Dashboard Header Title */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-black text-slate-900 sm:text-3xl tracking-tight">
                Dasbor Overview
              </h1>
              <p className="text-sm text-slate-500">
                Ringkasan statistik pengunjung, transaksi penjualan tiket, dan operasional wisata.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm border border-slate-200/80">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sistem Operasional Aktif</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
            {stats.map((item, index) => (
              <StatCard key={item.id} item={item} delay={index * 80} />
            ))}
          </div>

          {/* Side-by-Side Flex/Grid Container: Ringkasan Aktivitas (Kiri) & Kalender mendatang (Kanan) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch w-full">
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
              <ActivityChart bookings={bookings} />
            </div>
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
              <MiniCalendar
                bookings={bookings}
                onNavigateToCalendar={can('loket') ? () => handleNavSelect('mo-tiket-calendar') : undefined}
              />
            </div>
          </div>

          {/* Aktivitas Terbaru: Full-Width (100%) meregang mengisi seluruh area bawah */}
          <div className="w-full">
            <RecentActivities items={activities} query={query} />
          </div>
        </>
      );
    }

    if (
      activeNav === 'kasir-dash-calendar' ||
      activeNav === 'kasir-calendar' ||
      activeNav === 'mo-tiket-calendar' ||
      activeNav === 'admin-tiket-calendar'
    ) {
      return <BookingCalendarView bookings={bookings} cashierName={sessionProfile?.userName ?? 'Kasir Loket'} />;
    }

    if (activeNav === 'mo-dash-sales') {
      return (
        <ReportsView
          activeTab="tickets"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    // Penjualan Online: Manajer & Admin; rekening hanya bisa diubah Manajer
    if (activeNav === 'mo-tiket-online' && can('tiket')) {
      return (
        <OnlineSalesView
          canEditBank={currentRole === 'Manajer'}
          destinationName={destinationInfo.name}
          onToast={showToast}
        />
      );
    }

    // 2. MANAJEMEN TIKET DAN TRANSAKSI
    // A. Mengelola Tiket (Daftar & Form Buat Jenis Tiket) - Hak Akses Manajer / Admin
    if (
      activeNav === 'mo-tiket' ||
      activeNav === 'admin-tiket' ||
      activeNav === 'mo-tiket-manage' ||
      activeNav === 'admin-tiket-manage'
    ) {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="kelola-tiket"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // B. Mengelola Kategori Tiket
    if (activeNav === 'mo-tiket-categories' || activeNav === 'admin-tiket-categories') {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="kategori"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // Penjualan Tiket (Kasir / Loket Transaksi)
    if (
      activeNav === 'kasir-tiket' ||
      activeNav === 'kasir-tiket-sales' ||
      activeNav === 'mo-tiket-sales' ||
      activeNav === 'admin-tiket-sales' ||
      activeNav === 'tiket'
    ) {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="pesan"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // Validasi Tiket (Gerbang Masuk)
    if (
      activeNav === 'kasir-tiket-validate' ||
      activeNav === 'mo-tiket-validate' ||
      activeNav === 'admin-tiket-validate'
    ) {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="validasi"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // Rekap & Close Order (Kasir: Laporan Keuangan & Rekapan)
    if (
      activeNav === 'kasir-dash-rekap' ||
      activeNav === 'admin-dash-rekap' ||
      activeNav === 'mo-tiket-closeorder' ||
      activeNav === 'admin-tiket-closeorder'
    ) {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="rekap-close-order"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // Riwayat Penjualan
    if (
      activeNav === 'admin-tiket-history' ||
      activeNav === 'kasir-tiket-history' ||
      activeNav === 'mo-tiket-history'
    ) {
      return (
        <TicketsPage
          bookings={bookings}
          tickets={tickets}
          categories={categories}
          onCreate={handleCreateBooking}
          onValidate={handleValidateTicket}
          onUpdateTickets={saveTicketTypes}
          onUpdateCategories={saveCategories}
          onToast={showToast}
          initialTab="riwayat"
          currentRole={can('tiket') ? 'Manajer' : 'kasir'}
          cashierName={sessionProfile?.userName ?? 'Kasir Loket'}
        />
      );
    }

    // 3. MANAJEMEN DATA PENGUNJUNG DAN LAPORAN (Menu Tunggal Langsung)
    if (
      activeNav === 'mo-laporan' ||
      activeNav === 'admin-laporan' ||
      activeNav === 'mo-report-visitors-cat' ||
      activeNav === 'admin-report-visitors-cat'
    ) {
      return (
        <ReportsView
          activeTab="visitors-cat"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    if (activeNav === 'mo-report-finance' || activeNav === 'admin-report-finance') {
      return (
        <ReportsView
          activeTab="finance"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    if (activeNav === 'mo-report-print' || activeNav === 'admin-report-print') {
      return (
        <ReportsView
          activeTab="print"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    if (activeNav === 'mo-report-revenue-sharing') {
      return (
        <ReportsView
          activeTab="revenue-sharing"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    if (activeNav === 'admin-report-expenses' || activeNav === 'mo-report-expenses') {
      return (
        <ReportsView
          activeTab="expenses"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    if (activeNav === 'admin-report-tickets' || activeNav === 'mo-report-tickets') {
      return (
        <ReportsView
          activeTab="tickets"
          bookings={bookings}
          categoryStats={categoryStats}
          revenueShares={revenueShares}
          expenses={expenses}
          destination={destinationInfo}
          onUpdateExpenses={expenseStore.save}
          onToast={showToast}
        />
      );
    }

    // 4. MANAJEMEN INFORMASI DESTINASI
    if (
      activeNav === 'mo-destinasi' ||
      activeNav === 'admin-destinasi' ||
      activeNav === 'mo-dest-profile' ||
      activeNav === 'admin-dest-info' ||
      activeNav === 'mo-dest-gallery' ||
      activeNav === 'admin-dest-gallery'
    ) {
      return (
        <DestinationProfileView
          key={destinationInfo.name}
          initialData={destinationInfo}
          onSave={destinationStore.save}
          place={ownPlace}
          change={placeChange}
          canRequestChange={currentRole === 'Manajer'}
          onSaveVisitInfo={(info) => (ownPlace ? savePlace({ ...ownPlace, ...info }) : false)}
          onRequestChange={(after, reason) =>
            !!ownPlace &&
            !!sessionProfile &&
            submitChangeRequest({
              placeId: ownPlace.id,
              requesterName: sessionProfile.userName,
              requesterEmail: sessionProfile.email,
              before: toOfficial(ownPlace),
              after,
              reason,
            })
          }
          rating={reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0}
          totalReviews={reviews.length}
          lowestTicketPrice={Math.min(...tickets.filter((t) => t.sellCounter || t.sellOnline).map(ticketPrice), Infinity)}
          onToast={showToast}
        />
      );
    }

    // 5. MANAJEMEN ULASAN DAN PENGADUAN
    if (
      activeNav === 'mo-ulasan' ||
      activeNav === 'mo-reviews-view' ||
      activeNav === 'mo-reviews-reply' ||
      activeNav === 'admin-dest-reviews' ||
      activeNav === 'admin-reviews-view' ||
      activeNav === 'admin-dest-reply'
    ) {
      const isReplyOnly =
        activeNav === 'mo-reviews-reply' || activeNav === 'admin-dest-reply';
      return (
        <ReviewsView
          reviews={reviews}
          onReplyReview={handleReplyReview}
          currentUser={{
            name: sessionProfile?.userName ?? 'Staf Manajer',
            role: sessionProfile?.userRoleName ?? 'Manajer',
          }}
          onToast={showToast}
          filterOnlyUnreplied={isReplyOnly}
        />
      );
    }

    // 6. MANAJEMEN AKUN
    if (activeNav === 'mo-akun' || activeNav === 'mo-staff-accounts') {
      return (
        <StaffManagementView destinationName={destinationInfo.name} onToast={showToast} />
      );
    }

    // Fallback: Dashboard
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-base font-bold text-slate-700">Memuat halaman...</p>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#E6F2FD] print:bg-white print:block">
      <Sidebar
        currentRole={currentRole}
        access={access}
        activeId={activeNav}
        onSelect={handleNavSelect}
        onLogout={requestLogout}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        collapsed={sidebarCollapsed}
      />

      <div className="flex min-w-0 flex-1 flex-col print:block print:w-full print:p-0">
        <Header
          currentRole={currentRole}
          access={access}
          query={query}
          onQueryChange={setQuery}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenProfile={openProfile}
          onOpenBugReport={openBugReport}
          onLogout={requestLogout}
          bookings={seesTransactions ? bookings : []}
          onNavSelect={handleNavSelect}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        />

        <main className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8 print:block print:p-0 print:m-0 print:gap-0">
          {renderMainContent()}
        </main>
      </div>


      {logoutDialog}

      {/* Toast Notification */}
      <Toast toast={toast} />
    </div>
  );
}

export default App;
