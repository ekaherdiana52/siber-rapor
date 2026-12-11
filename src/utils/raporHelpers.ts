import { PageKey, UserRole } from '../types/rapor';

export function buildAutoDeskripsi(
  namaMapel: string,
  nilaiAkhir: number | null,
  capaian: string
): string {
  if (nilaiAkhir === null) return '';
  const cleanCapaian = capaian.trim()
    ? capaian.charAt(0).toLowerCase() + capaian.slice(1)
    : 'kompetensi inti mata pelajaran terkait';

  if (nilaiAkhir >= 90) {
    return `Menunjukkan penguasaan sangat baik dan mendalam pada mata pelajaran ${namaMapel}, khususnya dalam ${cleanCapaian}`;
  }
  if (nilaiAkhir >= 80) {
    return `Menunjukkan penguasaan baik pada mata pelajaran ${namaMapel} dalam hal ${cleanCapaian}`;
  }
  if (nilaiAkhir >= 75) {
    return `Menunjukkan penguasaan cukup baik pada mata pelajaran ${namaMapel}, dan perlu terus mengasah konsistensi dalam ${cleanCapaian}`;
  }
  return `Memerlukan pendampingan lebih lanjut pada mata pelajaran ${namaMapel} untuk mencapai pemahaman mendalam terkait ${cleanCapaian}`;
}

export interface RolePermission {
  pages: PageKey[];
  canEditStudents: boolean;
  canEditTeachers: boolean;
  canEditClasses: boolean;
  canEditSubjects: boolean;
  canEditTeachingAssignments: boolean;
  canEditGrades: boolean;
  canEditAttendance: boolean;
  canEditCocurricular: boolean;
  canEditExtracurricular: boolean;
  canEditHomeroomNotes: boolean;
  canEditSettings: boolean;
  canPrintReport: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermission> = {
  'Administrator Kurikulum': {
    pages: [
      'dashboard',
      'siswa',
      'guru',
      'kelas',
      'mapel',
      'nilai',
      'absensi',
      'kokurikuler',
      'ekstrakurikuler',
      'catatan',
      'rapor',
      'pengaturan',
    ],
    canEditStudents: true,
    canEditTeachers: true,
    canEditClasses: true,
    canEditSubjects: true,
    canEditTeachingAssignments: true,
    canEditGrades: true,
    canEditAttendance: true,
    canEditCocurricular: true,
    canEditExtracurricular: true,
    canEditHomeroomNotes: true,
    canEditSettings: true,
    canPrintReport: true,
  },
  'Kepala Sekolah': {
    pages: ['dashboard', 'siswa', 'guru', 'kelas', 'mapel', 'rapor', 'pengaturan'],
    canEditStudents: false,
    canEditTeachers: false,
    canEditClasses: false,
    canEditSubjects: false,
    canEditTeachingAssignments: false,
    canEditGrades: false,
    canEditAttendance: false,
    canEditCocurricular: false,
    canEditExtracurricular: false,
    canEditHomeroomNotes: false,
    canEditSettings: false,
    canPrintReport: true,
  },
  'Wali Kelas': {
    pages: [
      'dashboard',
      'siswa',
      'nilai',
      'absensi',
      'kokurikuler',
      'ekstrakurikuler',
      'catatan',
      'rapor',
    ],
    canEditStudents: true,
    canEditTeachers: false,
    canEditClasses: false,
    canEditSubjects: false,
    canEditTeachingAssignments: false,
    canEditGrades: true,
    canEditAttendance: true,
    canEditCocurricular: true,
    canEditExtracurricular: true,
    canEditHomeroomNotes: true,
    canEditSettings: false,
    canPrintReport: true,
  },
  'Guru Mata Pelajaran': {
    pages: ['dashboard', 'siswa', 'mapel', 'nilai'],
    canEditStudents: false,
    canEditTeachers: false,
    canEditClasses: false,
    canEditSubjects: false,
    canEditTeachingAssignments: false,
    canEditGrades: true,
    canEditAttendance: false,
    canEditCocurricular: false,
    canEditExtracurricular: false,
    canEditHomeroomNotes: false,
    canEditSettings: false,
    canPrintReport: false,
  },
};

export function getPermissions(role?: UserRole | null): RolePermission {
  if (!role || !(role in ROLE_PERMISSIONS)) {
    return ROLE_PERMISSIONS['Guru Mata Pelajaran'];
  }
  return ROLE_PERMISSIONS[role];
}

export function canAccessPage(role: UserRole | undefined | null, page: PageKey): boolean {
  return getPermissions(role).pages.includes(page);
}
