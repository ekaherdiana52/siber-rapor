import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardEdit,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Printer,
  RefreshCw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { PageKey } from '../types/rapor';
import { canAccessPage, getPermissions } from '../utils/raporHelpers';
import { SchoolLogo } from './SchoolLogo';

interface NavGroup {
  label: string;
  items: { key: PageKey; title: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [{ key: 'dashboard', title: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Data Master',
    items: [
      { key: 'siswa', title: 'Data Siswa', icon: GraduationCap },
      { key: 'guru', title: 'Data Guru', icon: Users },
      { key: 'kelas', title: 'Data Kelas', icon: Layers },
      { key: 'mapel', title: 'Mata Pelajaran', icon: BookOpen },
    ],
  },
  {
    label: 'Asesmen & Rapor',
    items: [
      { key: 'nilai', title: 'Input Nilai', icon: ClipboardEdit },
      { key: 'absensi', title: 'Absensi Siswa', icon: CalendarCheck },
      { key: 'kokurikuler', title: 'Kokurikuler', icon: FileSpreadsheet },
      { key: 'ekstrakurikuler', title: 'Ekstrakurikuler', icon: Award },
      { key: 'catatan', title: 'Catatan Wali Kelas', icon: MessageSquareQuote },
    ],
  },
  {
    label: 'Dokumen & Sistem',
    items: [
      { key: 'rapor', title: 'Pratinjau & Cetak Rapor', icon: Printer },
      { key: 'pengaturan', title: 'Pengaturan Rapor', icon: Settings },
    ],
  },
];

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Dashboard Akademik',
  siswa: 'Data Siswa',
  guru: 'Data Guru',
  kelas: 'Data Kelas',
  mapel: 'Mata Pelajaran & Penugasan',
  nilai: 'Input Nilai & Capaian Kompetensi',
  absensi: 'Absensi Siswa',
  kokurikuler: 'Kokurikuler & Projek Pembelajaran Mendalam',
  ekstrakurikuler: 'Ekstrakurikuler',
  catatan: 'Catatan Wali Kelas',
  pengaturan: 'Pengaturan Rapor & Tahun Pelajaran',
  rapor: 'Pratinjau & Cetak Rapor',
};

export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    activePage,
    setActivePage,
    activeSemester,
    setActiveSemester,
    settings,
    logout,
    refreshAllData,
    isDataLoading,
    dataError,
    toastMessage,
  } = useRapor();
  const [mobileOpen, setMobileOpen] = useState(false);

  const permissions = getPermissions(currentUser?.role);

  const visibleNavGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => canAccessPage(currentUser?.role, item.key)),
      })).filter((group) => group.items.length > 0),
    [currentUser?.role]
  );

  const handleNav = (key: PageKey) => {
    setActivePage(key);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B2240] text-white">
      {/* Brand Block */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SchoolLogo className="w-9 h-9 shrink-0" variant="light" />
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-white truncate">SIBER-RAPOR</p>
            <p className="text-[11px] text-sky-300 truncate">{settings.namaSekolah}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links (Filtered by Role) */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navigasi utama">
        {visibleNavGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNav(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-sky-300'}`} />
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Logged-in User Footer */}
      <div className="p-4 border-t border-white/10 bg-[#081A32]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{currentUser?.name}</p>
            <p className="text-[11px] text-sky-300 truncate">
              {currentUser?.role}
              {currentUser?.kelasAmpuan ? ` · ${currentUser.kelasAmpuan}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            title="Keluar"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Keluar dari sistem"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="print-shell min-h-screen bg-slate-50 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print print:hidden hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen border-r border-slate-200">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="no-print print:hidden fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="print-shell-content flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print print:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0B2240] rounded-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline truncate">{settings.namaSekolah}</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate">TP {settings.tahunPelajaran}</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 font-medium whitespace-nowrap">{currentUser?.role}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-[#0B2240] truncate leading-tight">
                {PAGE_TITLES[activePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => refreshAllData()}
              disabled={isDataLoading}
              title="Sinkronkan ulang data dari Supabase"
              className="p-2 text-slate-500 hover:text-[#0B2240] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Sinkronkan data"
            >
              <RefreshCw className={`w-4 h-4 ${isDataLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Semester Segmented Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveSemester('Ganjil')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeSemester === 'Ganjil'
                    ? 'bg-white text-[#0B2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ganjil
              </button>
              <button
                type="button"
                onClick={() => setActiveSemester('Genap')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeSemester === 'Genap'
                    ? 'bg-white text-[#0B2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Genap
              </button>
            </div>

            {activePage !== 'rapor' && permissions.canPrintReport && (
              <button
                type="button"
                onClick={() => setActivePage('rapor')}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Pratinjau Rapor</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="print-main flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {dataError && (
            <div className="no-print mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{dataError}</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="no-print print:hidden fixed bottom-5 right-5 z-50 bg-[#0B2240] text-white px-4 py-3 rounded-lg shadow-lg border border-sky-500/40 flex items-center gap-2.5 text-xs sm:text-sm font-medium max-w-md"
        >
          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
