import React, { useState } from 'react';
import { Bell, Building2, ChevronDown, LogOut, Menu, Search, User, X } from 'lucide-react';
import { SUPER_ADMIN_MENU, SuperAdminSidebar } from './SuperAdminSidebar';
import ProfileAvatar from '@/components/common/ProfileAvatar';
import { useDismiss } from '@/lib/useDismiss';
import { usePageTransition } from '@/lib/usePageTransition';
import type { SessionProfile } from '@/types/profile';
import type { MitraAccount, SuperAdminTab } from '@/types/superAdmin';

type Props = {
  activeTab: SuperAdminTab;
  onSelectTab: (tab: SuperAdminTab) => void;
  pendingCount: number;
  openBugCount: number;
  pendingChangeCount: number;
  pendingRefundCount: number;
  mitraList: MitraAccount[];
  onOpenMitra: (mitra: MitraAccount) => void;
  profile: SessionProfile;
  onOpenProfile: () => void;
  onLogout: () => void;
  children: React.ReactNode;
};

const MAX_MITRA_RESULTS = 5;
const resultClass = 'flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-blue-50';
const headingClass = 'px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400';

export function SuperAdminLayout({
  activeTab,
  onSelectTab,
  pendingCount,
  openBugCount,
  pendingChangeCount,
  pendingRefundCount,
  mitraList,
  onOpenMitra,
  profile,
  onOpenProfile,
  onLogout,
  children,
}: Props) {
  const pageRef = usePageTransition(activeTab);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useDismiss<HTMLDivElement>(searchOpen, () => setSearchOpen(false));
  const notifRef = useDismiss<HTMLDivElement>(notifOpen, () => setNotifOpen(false));
  const profileRef = useDismiss<HTMLDivElement>(profileOpen, () => setProfileOpen(false));

  const badges: Partial<Record<SuperAdminTab, number>> = {
    'validasi-mitra': pendingCount,
    'perubahan-data': pendingChangeCount,
    refund: pendingRefundCount,
    'laporan-bug': openBugCount,
  };

  const notifications = (
    [
      ['validasi-mitra', pendingCount, 'pengajuan mitra menunggu verifikasi'],
      ['perubahan-data', pendingChangeCount, 'perubahan data menunggu persetujuan'],
      ['refund', pendingRefundCount, 'refund perlu ditransfer manual'],
      ['laporan-bug', openBugCount, 'laporan bug belum selesai'],
    ] as const
  ).filter(([, count]) => count > 0);
  const totalNotifications = notifications.reduce((sum, [, count]) => sum + count, 0);

  const term = query.trim().toLowerCase();
  const menuResults = term ? SUPER_ADMIN_MENU.filter((item) => item.label.toLowerCase().includes(term)) : [];
  const mitraResults = term
    ? mitraList
        .filter((m) => `${m.destinationName} ${m.pic.fullName} ${m.city}`.toLowerCase().includes(term))
        .slice(0, MAX_MITRA_RESULTS)
    : [];

  const choose = (action: () => void) => {
    action();
    setQuery('');
  };

  return (
    <div className="flex min-h-screen bg-[#E6F2FD]">
      <SuperAdminSidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        badges={badges}
        onLogout={onLogout}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        collapsed={sidebarCollapsed}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header — styling sama dengan Header.tsx */}
        <header className="app-header sticky top-0 z-30 border-b border-ocean-100/80 bg-white/90 backdrop-blur-md">
          <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-xl p-2 text-ocean-800 transition hover:bg-ocean-50 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden rounded-xl p-2 text-ocean-800 transition hover:bg-ocean-50 lg:flex"
              aria-label={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
              title={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
            >
              <Menu className="h-6 w-6" />
            </button>

            <div ref={searchRef} className="relative w-full max-w-md">
              <label className="group relative flex w-full items-center">
                <Search className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-ocean-400 transition-colors group-focus-within:text-[#286EF2]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                  placeholder="Cari menu, nama wisata, atau nama PIC..."
                  className="w-full rounded-full border border-ocean-100 bg-ocean-50/70 py-2.5 pl-11 pr-10 text-xs text-slate-700 transition placeholder:text-slate-400 focus:border-[#286EF2] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 sm:text-sm"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 rounded-full p-0.5 text-slate-400 transition hover:text-slate-700"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </label>

              {term && searchOpen && (
                <div data-testid="hasil-cari" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-100 bg-white pb-2 shadow-2xl shadow-slate-200/70">
                  {menuResults.length + mitraResults.length === 0 && (
                    <p className="px-4 py-6 text-center text-sm text-slate-400">Tidak ada hasil untuk &ldquo;{query}&rdquo;</p>
                  )}
                  {menuResults.length > 0 && <p className={headingClass}>Menu &amp; Fitur</p>}
                  {menuResults.map(({ id, label, Icon }) => (
                    <button key={id} type="button" onClick={() => choose(() => onSelectTab(id))} className={resultClass}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#286EF2]/10 text-[#286EF2]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="truncate text-sm font-semibold text-slate-800">{label}</span>
                    </button>
                  ))}
                  {mitraResults.length > 0 && <p className={headingClass}>Mitra Wisata</p>}
                  {mitraResults.map((mitra) => (
                    <button key={mitra.id} type="button" onClick={() => choose(() => onOpenMitra(mitra))} className={resultClass}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-800">{mitra.destinationName}</span>
                        <span className="block truncate text-[11px] text-slate-400">
                          {mitra.pic.fullName} · {mitra.status}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-4">
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  className="relative rounded-full p-2.5 text-ocean-700 transition hover:bg-ocean-50"
                  aria-label="Notifikasi"
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-5 w-5" />
                  {totalNotifications > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                      {totalNotifications}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="animate-fade-in-up absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-ocean-100 bg-white shadow-2xl sm:w-80">
                    <div className="border-b border-ocean-50 px-4 py-3">
                      <p className="text-sm font-bold text-ocean-900">Notifikasi</p>
                    </div>
                    <ul>
                      {notifications.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-400">Belum ada notifikasi.</li>}
                      {notifications.map(([tab, count, text]) => (
                        <li key={tab}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectTab(tab);
                              setNotifOpen(false);
                            }}
                            className="w-full px-4 py-3 text-left text-sm text-slate-700 transition hover:bg-ocean-50/60"
                          >
                            <b>{count}</b> {text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(!profileOpen);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-full p-1 transition hover:bg-ocean-50 sm:pl-2 sm:pr-3"
                >
                  <ProfileAvatar initials={profile.avatarText} imageUrl={profile.avatarDataUrl} />
                  <div className="hidden text-left leading-tight sm:block">
                    <p className="text-xs font-bold text-ocean-950">{profile.userName}</p>
                    <p className="text-[11px] font-medium text-ocean-600">{profile.title}</p>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
                </button>

                {profileOpen && (
                  <div className="animate-fade-in-up absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-ocean-100 bg-white p-2 shadow-2xl">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-xs font-bold text-slate-900">{profile.userName}</p>
                      <p className="text-[11px] text-slate-500">{profile.userRoleName}</p>
                    </div>
                    <div className="space-y-0.5 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onOpenProfile();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <User className="h-4 w-4 text-slate-500" />
                        Profil Saya
                      </button>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onLogout();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout / Keluar Sesi
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main ref={pageRef} className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default SuperAdminLayout;
