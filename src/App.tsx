import React from 'react';
import { RaporProvider, useRapor } from './context/RaporContext';
import { LoginPage } from './components/LoginPage';
import { SidebarLayout } from './components/SidebarLayout';
import { DashboardPage } from './components/DashboardPage';
import { StudentsPage } from './components/StudentsPage';
import { TeachersPage } from './components/TeachersPage';
import { ClassesPage } from './components/ClassesPage';
import { SubjectsPage } from './components/SubjectsPage';
import { GradesPage } from './components/GradesPage';
import { AttendancePage } from './components/AttendancePage';
import { CocurricularPage } from './components/CocurricularPage';
import { ExtracurricularPage } from './components/ExtracurricularPage';
import { HomeroomNotesPage } from './components/HomeroomNotesPage';
import { SettingsPage } from './components/SettingsPage';
import { ReportPreviewPage } from './components/ReportPreviewPage';
import { SchoolLogo } from './components/SchoolLogo';
import { canAccessPage } from './utils/raporHelpers';

function SiberRaporShell() {
  const { currentUser, isAuthLoading, isDataLoading, activePage } = useRapor();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <SchoolLogo className="w-12 h-12 mb-3" variant="color" />
        <p className="text-sm font-semibold text-[#0B2240]">Memuat sesi SIBER-RAPOR...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  const effectivePage = canAccessPage(currentUser.role, activePage) ? activePage : 'dashboard';

  const renderPage = () => {
    switch (effectivePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'siswa':
        return <StudentsPage />;
      case 'guru':
        return <TeachersPage />;
      case 'kelas':
        return <ClassesPage />;
      case 'mapel':
        return <SubjectsPage />;
      case 'nilai':
        return <GradesPage />;
      case 'absensi':
        return <AttendancePage />;
      case 'kokurikuler':
        return <CocurricularPage />;
      case 'ekstrakurikuler':
        return <ExtracurricularPage />;
      case 'catatan':
        return <HomeroomNotesPage />;
      case 'pengaturan':
        return <SettingsPage />;
      case 'rapor':
        return <ReportPreviewPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <SidebarLayout>
      {isDataLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-[#0B2240]">Menarik data dari database Supabase...</p>
        </div>
      ) : (
        renderPage()
      )}
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <RaporProvider>
      <SiberRaporShell />
    </RaporProvider>
  );
}
