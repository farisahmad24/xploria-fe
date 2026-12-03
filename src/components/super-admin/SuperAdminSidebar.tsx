import React from 'react';
import { Bug, FileCheck2, History, Landmark, LogOut, MapPin, PencilLine, Undo2, User, X } from 'lucide-react';
import type { SuperAdminTab } from '@/types/superAdmin';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';

export const SUPER_ADMIN_MENU: { id: SuperAdminTab; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[] = [
  { id: 'validasi-mitra', label: 'Validasi Mitra Wisata', Icon: FileCheck2 },
  { id: 'tempat-wisata', label: 'Tempat Wisata', Icon: MapPin },
  { id: 'perubahan-data', label: 'Perubahan Data', Icon: PencilLine },
  { id: 'aktivasi-online', label: 'Aktivasi Online', Icon: Landmark },
  { id: 'refund', label: 'Pengembalian Dana', Icon: Undo2 },
  { id: 'laporan-bug', label: 'Laporan Bug', Icon: Bug },
  { id: 'audit-log', label: 'Audit Log Sistem', Icon: History },
];

type Props = {
  activeTab: SuperAdminTab;
  onSelectTab: (tab: SuperAdminTab) => void;
  /** Jumlah yang menunggu tindakan per menu. */
  badges: Partial<Record<SuperAdminTab, number>>;
  onLogout: () => void;
  open: boolean;
  onClose: () => void;
  /** Mode ringkas (desktop). Dikelola parent (SuperAdminLayout). */
  collapsed?: boolean;
};

/** Tampilannya sama dengan Sidebar.tsx milik pengelola. */
export function SuperAdminSidebar({ activeTab, onSelectTab, badges, onLogout, open, onClose, collapsed = false }: Props) {
  const hideWhenCollapsed = collapsed ? 'lg:hidden' : '';

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-ocean-950/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden print:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden="true"
      />

      <aside
        className={`app-sidebar fixed inset-y-0 left-0 z-50 flex w-80 flex-col overflow-hidden bg-white text-slate-800 shadow-2xl transition-[transform,width] duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none print:hidden ${
          collapsed ? 'lg:w-20' : 'lg:w-72'
        } ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="relative flex h-[72px] shrink-0 flex-row items-start justify-center gap-2.5 px-5 pt-4">
          {collapsed ? (
            <img src={logoHorizontal} alt="Xploria" className="h-10 w-10 select-none object-cover object-left drop-shadow-sm" />
          ) : (
            <div className="flex flex-col items-center gap-1">
              <img src={logoHorizontal} alt="Xploria" className="h-10 w-auto max-w-[180px] select-none object-contain drop-shadow-sm" />
              <p className="whitespace-nowrap text-[11px] font-medium leading-snug text-slate-500">Pemesanan Tiket Wisata</p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-5 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 space-y-3 overflow-y-auto pb-6 pl-3 pr-0 pt-6">
          {SUPER_ADMIN_MENU.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            const badge = badges[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  onClose();
                }}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? label : undefined}
                className={`sidebar-curved-tab flex items-center gap-3.5 px-3 py-3 text-left text-sm ${
                  isActive ? 'w-full' : 'w-[calc(100%-0.75rem)]'
                } ${collapsed ? 'lg:mr-0 lg:justify-center lg:gap-0 lg:px-0' : ''} ${
                  isActive ? 'sidebar-curved-tab-active' : 'rounded-full font-semibold text-slate-700 hover:bg-[#E6F2FD]'
                }`}
              >
                <Icon className={`h-6 w-6 shrink-0 ${isActive ? 'text-[#286EF2]' : 'text-slate-500'}`} />
                <span className={`flex-1 truncate leading-snug ${hideWhenCollapsed}`}>{label}</span>
                {!!badge && !isActive && (
                  <span className={`shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black leading-none text-slate-900 ${hideWhenCollapsed}`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2.5 border-t border-slate-200 px-4 pb-5 pt-3">
          <div className={`flex items-center gap-2 px-1 ${collapsed ? 'lg:justify-center' : ''}`}>
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
            <span className={`min-w-0 truncate text-xs font-semibold text-slate-700 ${hideWhenCollapsed}`}>Xploria Wisata Aktif</span>
          </div>
          <div className={`rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-inner ${hideWhenCollapsed}`}>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <User className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>ROLE PENGGUNA AKTIF</span>
            </div>
            <p className="mt-1 truncate text-xs font-extrabold text-slate-900">SUPER ADMIN</p>
          </div>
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
}

export default SuperAdminSidebar;
