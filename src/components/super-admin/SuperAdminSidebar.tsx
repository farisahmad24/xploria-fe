import React from 'react';
import {
  Bug,
  FileCheck2,
  History,
  Landmark,
  LogOut,
  MapPin,
  PencilLine,
  Undo2,
  User,
  X,
} from 'lucide-react';
import type { SuperAdminTab } from '../../types/superAdmin';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';

interface SuperAdminSidebarProps {
  activeTab: SuperAdminTab;
  onSelectTab: (tab: SuperAdminTab) => void;
  pendingCount: number;
  openBugCount: number;
  pendingChangeCount: number;
  pendingRefundCount: number;
  onLogout: () => void;
  open: boolean;
  onClose: () => void;
  /** Mode ringkas (desktop). Dikelola parent (SuperAdminLayout). */
  collapsed?: boolean;
}

type NavItem = {
  id: SuperAdminTab;
  label: string;
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  badge?: number;
};

export const SuperAdminSidebar: React.FC<SuperAdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  pendingCount,
  openBugCount,
  pendingChangeCount,
  pendingRefundCount,
  onLogout,
  open,
  onClose,
  collapsed = false,
}) => {
  const navItems: NavItem[] = [
    {
      id: 'validasi-mitra',
      label: 'Validasi Mitra Wisata',
      Icon: FileCheck2,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'tempat-wisata',
      label: 'Tempat Wisata',
      Icon: MapPin,
    },
    {
      id: 'perubahan-data',
      label: 'Perubahan Data',
      Icon: PencilLine,
      badge: pendingChangeCount > 0 ? pendingChangeCount : undefined,
    },
    {
      id: 'aktivasi-online',
      label: 'Aktivasi Online',
      Icon: Landmark,
    },
    {
      id: 'refund',
      label: 'Refund Manual',
      Icon: Undo2,
      badge: pendingRefundCount > 0 ? pendingRefundCount : undefined,
    },
    {
      id: 'laporan-bug',
      label: 'Laporan Bug',
      Icon: Bug,
      badge: openBugCount > 0 ? openBugCount : undefined,
    },
    {
      id: 'audit-log',
      label: 'Audit Log Sistem',
      Icon: History,
    },
  ];

  const handleSelect = (id: SuperAdminTab) => {
    onSelectTab(id);
    onClose();
  };

  const hideWhenCollapsed = collapsed ? 'lg:hidden' : '';

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-ocean-950/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Sidebar Panel — identik dgn Sidebar.tsx */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-80 flex-col overflow-hidden bg-[#286EF2] text-white shadow-2xl transition-[transform,width] duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          collapsed ? 'lg:w-20' : 'lg:w-72'
        } ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Header: Logo + nama app — sama persis dengan Sidebar.tsx */}
        <div className="relative flex h-[72px] shrink-0 flex-row items-center justify-center gap-2.5 px-5">
          {/* Logo putih monokrom agar terlihat di latar biru; mode ringkas menampilkan bagian ikon saja */}
          <img
            src={logoHorizontal}
            alt="Ploria Logo"
            className={
              collapsed
                ? 'h-10 w-10 object-cover object-left drop-shadow-sm select-none'
                : 'h-10 w-auto max-w-[180px] object-contain drop-shadow-sm select-none'
            }
            style={{ filter: 'brightness(0) invert(1)' }}
          />
          {/* Close button — mobile only */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-5 rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className={`no-scrollbar flex-1 overflow-y-auto pl-4 pr-0 pt-6 pb-6 space-y-1.5 ${collapsed ? 'lg:pl-3' : ''}`}>
          {navItems.map((item) => {
            const { id, label, Icon, badge } = item;
            const isActive = activeTab === id;

            return (
              <div key={id} className="w-full">
                <button
                  type="button"
                  onClick={() => handleSelect(id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={`sidebar-curved-tab flex w-full items-center gap-3.5 px-4 py-3 text-left text-sm ${
                    collapsed ? 'lg:justify-center lg:gap-0 lg:px-0 lg:mr-0' : ''
                  } ${
                    isActive
                      ? 'sidebar-curved-tab-active'
                      : 'mr-4 rounded-full font-semibold text-white hover:bg-white/10'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? 'text-[#286EF2]' : 'text-white'
                    }`}
                  />
                  <span className={`flex-1 truncate leading-snug ${hideWhenCollapsed}`}>{label}</span>

                  {/* Badge pending count — disembunyikan saat tab aktif / diklik */}
                  {!isActive && badge !== undefined && (
                    <span
                      className={`ml-auto shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black leading-none text-slate-900 animate-pulse ${hideWhenCollapsed}`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Footer — identik dengan Sidebar.tsx */}
        <div className="mt-auto px-4 pb-5 pt-3 space-y-2.5 border-t border-white/15">
          {/* Status */}
          <div className={`flex items-center gap-2 px-1 ${collapsed ? 'lg:justify-center' : ''}`}>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className={`text-xs font-semibold text-white ${hideWhenCollapsed}`}>Xploria Wisata Aktif</span>
          </div>

          {/* Role Card */}
          <div className={`rounded-2xl border border-white/20 bg-white/10 p-3 shadow-inner ${hideWhenCollapsed}`}>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-100">
              <User className="h-3.5 w-3.5 text-white shrink-0" />
              <span>ROLE PENGGUNA AKTIF</span>
            </div>
            <p className="mt-1 truncate text-xs font-extrabold text-white">
              SUPER ADMIN (PUSAT KONTROL)
            </p>
          </div>

          {/* Logout Button — sama persis */}
          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Logout Sesi' : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF4D5E] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-red-900/20 transition hover:bg-[#ff3347] ${
              collapsed ? 'lg:px-0' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={hideWhenCollapsed}>Logout Sesi</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default SuperAdminSidebar;
