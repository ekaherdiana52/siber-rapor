import {
  AcademicYear,
  ActivityLog,
  AttendanceRecord,
  CocurricularRecord,
  ExtracurricularRecord,
  GradeRecord,
  HomeroomNoteRecord,
  KelompokMapel,
  Profile,
  ReportSettings,
  SchoolClass,
  SemesterType,
  Student,
  Subject,
  Teacher,
  TeachingAssignment,
  TingkatKelas,
  UserRole,
} from '../types/rapor';

type Row = Record<string, any>;

function str(row: Row, keys: string[], fallback = ''): string {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]);
    }
  }
  return fallback;
}

function nullableStr(row: Row, keys: string[]): string | null {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]);
    }
  }
  return null;
}

function num(row: Row, keys: string[], fallback = 0): number {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && !Number.isNaN(Number(row[k]))) {
      return Number(row[k]);
    }
  }
  return fallback;
}

function nullableNum(row: Row, keys: string[]): number | null {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && row[k] !== '' && !Number.isNaN(Number(row[k]))) {
      return Number(row[k]);
    }
  }
  return null;
}

function bool(row: Row, keys: string[], fallback = true): boolean {
  for (const k of keys) {
    if (typeof row[k] === 'boolean') return row[k];
  }
  return fallback;
}

function normalizeRole(raw: string): UserRole {
  const r = raw.trim().toLowerCase();
  if (r.includes('admin') || r.includes('kurikulum')) return 'Administrator Kurikulum';
  if (r.includes('kepala')) return 'Kepala Sekolah';
  if (r.includes('wali')) return 'Wali Kelas';
  return 'Guru Mata Pelajaran';
}

function normalizeSemester(raw: string): SemesterType {
  return raw.trim().toLowerCase() === 'genap' ? 'Genap' : 'Ganjil';
}

export const defaultSettingsFallback: ReportSettings = {
  namaSekolah: 'SMK Bhakti Insan Cendekia',
  npsn: '20265418',
  jenjang: 'SMK',
  programKeahlian: 'Bisnis Daring dan Pemasaran',
  kurikulum: 'Kurikulum Merdeka (Pendekatan Pembelajaran Mendalam)',
  alamatSekolah: 'Jl. Pendidikan Cendekia No. 48',
  kota: 'Bandung',
  tahunPelajaran: '2026/2027',
  semesterAktif: 'Ganjil',
  namaKepalaSekolah: 'Kepala Sekolah',
  nipKepalaSekolah: '-',
  tanggalRapor: new Date().toISOString().slice(0, 10),
  tampilkanKKTP: true,
  tampilkanKokurikuler: true,
  tampilkanEkstrakurikuler: true,
  catatanResmiSekolah:
    'Rapor hasil belajar ini disusun berdasarkan asesmen formatif dan sumatif sesuai prinsip Pembelajaran Mendalam Kurikulum Merdeka.',
};

export function mapProfile(row: Row): Profile {
  return {
    id: str(row, ['id']),
    email: str(row, ['email']),
    fullName: str(row, ['full_name', 'nama', 'name'], 'Pengguna'),
    role: normalizeRole(str(row, ['role'], 'Guru Mata Pelajaran')),
    teacherId: nullableStr(row, ['teacher_id']),
  };
}

export function mapAcademicYear(row: Row): AcademicYear {
  return {
    id: str(row, ['id']),
    tahunPelajaran: str(row, ['tahun_pelajaran', 'name', 'year_name', 'tahun'], '2026/2027'),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    isActive: bool(row, ['is_active', 'active'], false),
  };
}

export function mapTeacher(row: Row): Teacher {
  const jk = str(row, ['jenis_kelamin', 'gender'], 'L').toUpperCase();
  const statusRaw = str(row, ['status'], 'Tetap');
  const status: Teacher['status'] =
    statusRaw === 'Honorer' || statusRaw === 'Tamu Industri' ? statusRaw : 'Tetap';
  return {
    id: str(row, ['id']),
    nip: str(row, ['nip', 'nuptk'], '-'),
    nama: str(row, ['nama', 'name', 'full_name']),
    jenisKelamin: jk === 'P' ? 'P' : 'L',
    jabatan: str(row, ['jabatan', 'position'], 'Guru Mata Pelajaran'),
    bidangStudi: str(row, ['bidang_studi', 'subject_area', 'specialty'], '-'),
    email: str(row, ['email']),
    telepon: str(row, ['telepon', 'phone', 'no_hp']),
    status,
  };
}

export function mapClass(row: Row): SchoolClass {
  const tRaw = str(row, ['tingkat', 'grade_level', 'level'], 'X').toUpperCase();
  const tingkat: TingkatKelas = tRaw === 'XI' ? 'XI' : tRaw === 'XII' ? 'XII' : 'X';
  return {
    id: str(row, ['id']),
    namaKelas: str(row, ['nama_kelas', 'name', 'class_name']),
    tingkat,
    programKeahlian: str(
      row,
      ['program_keahlian', 'major'],
      'Bisnis Daring dan Pemasaran'
    ),
    waliKelasId: nullableStr(row, ['wali_kelas_id', 'homeroom_teacher_id', 'teacher_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    ruang: str(row, ['ruang', 'room'], '-'),
    kapasitas: num(row, ['kapasitas', 'capacity'], 32),
  };
}

export function mapStudent(row: Row): Student {
  const jk = str(row, ['jenis_kelamin', 'gender'], 'L').toUpperCase();
  const stRaw = str(row, ['status'], 'Aktif');
  const status: Student['status'] =
    stRaw === 'Pindah' || stRaw === 'Lulus' ? stRaw : 'Aktif';
  return {
    id: str(row, ['id']),
    nis: str(row, ['nis']),
    nisn: str(row, ['nisn']),
    nama: str(row, ['nama', 'name', 'full_name']),
    jenisKelamin: jk === 'P' ? 'P' : 'L',
    kelasId: str(row, ['kelas_id', 'class_id']),
    tempatLahir: str(row, ['tempat_lahir', 'birth_place']),
    tanggalLahir: str(row, ['tanggal_lahir', 'birth_date'], '2010-01-01'),
    agama: str(row, ['agama', 'religion'], 'Islam'),
    alamat: str(row, ['alamat', 'address']),
    namaOrtu: str(row, ['nama_ortu', 'parent_name', 'guardian_name']),
    teleponOrtu: str(row, ['telepon_ortu', 'parent_phone']),
    status,
  };
}

export function mapSubject(row: Row): Subject {
  const kelRaw = str(row, ['kelompok', 'category', 'group_name'], 'Umum');
  const kelompok: KelompokMapel =
    kelRaw === 'Kejuruan' || kelRaw === 'Muatan Lokal' ? kelRaw : 'Umum';
  let tingkat: TingkatKelas[] = ['X', 'XI', 'XII'];
  if (Array.isArray(row.tingkat)) {
    tingkat = row.tingkat.filter((t: any) => ['X', 'XI', 'XII'].includes(String(t)));
  } else if (typeof row.tingkat === 'string' && row.tingkat.trim()) {
    const parsed = row.tingkat
      .split(',')
      .map((s: string) => s.trim())
      .filter((t: string) => ['X', 'XI', 'XII'].includes(t)) as TingkatKelas[];
    if (parsed.length > 0) tingkat = parsed;
  }

  return {
    id: str(row, ['id']),
    kode: str(row, ['kode', 'code']),
    nama: str(row, ['nama', 'name']),
    kelompok,
    tingkat,
    guruId: nullableStr(row, ['guru_id', 'teacher_id']),
    kktp: num(row, ['kktp', 'kkm'], 75),
    jpPerMinggu: num(row, ['jp_per_minggu', 'hours_per_week', 'jp'], 4),
    capaianPembelajaran: str(row, ['capaian_pembelajaran', 'learning_outcomes', 'deskripsi']),
  };
}

export function mapTeachingAssignment(row: Row): TeachingAssignment {
  return {
    id: str(row, ['id']),
    teacherId: str(row, ['teacher_id', 'guru_id']),
    subjectId: str(row, ['subject_id', 'mapel_id']),
    classId: str(row, ['class_id', 'kelas_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
  };
}

export function mapGrade(row: Row): GradeRecord {
  return {
    id: str(row, ['id']),
    studentId: str(row, ['student_id']),
    subjectId: str(row, ['subject_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    formatif: nullableNum(row, ['formatif', 'nilai_formatif']),
    sumatifLingkup: nullableNum(row, ['sumatif_lingkup', 'nilai_sumatif_lingkup', 'sumatif_lm']),
    sumatifAkhir: nullableNum(row, ['sumatif_akhir', 'nilai_sumatif_akhir', 'sas']),
    nilaiAkhir: nullableNum(row, ['nilai_akhir', 'final_score']),
    deskripsi: str(row, ['deskripsi', 'description']),
    updatedAt: str(row, ['updated_at'], new Date().toISOString()),
  };
}

export function mapAttendance(row: Row): AttendanceRecord {
  return {
    id: str(row, ['id']),
    studentId: str(row, ['student_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    sakit: num(row, ['sakit'], 0),
    izin: num(row, ['izin'], 0),
    alpha: num(row, ['alpha', 'tanpa_keterangan'], 0),
    hariEfektif: num(row, ['hari_efektif'], 112),
  };
}

export function mapCocurricular(row: Row): CocurricularRecord {
  const predRaw = str(row, ['predikat'], 'Berkembang Sesuai Harapan');
  const validPreds: CocurricularRecord['predikat'][] = [
    'Sangat Berkembang',
    'Berkembang Sesuai Harapan',
    'Sedang Berkembang',
    'Mulai Berkembang',
  ];
  const predikat = validPreds.includes(predRaw as any)
    ? (predRaw as CocurricularRecord['predikat'])
    : 'Berkembang Sesuai Harapan';

  return {
    id: str(row, ['id']),
    studentId: str(row, ['student_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    temaProjek: str(row, ['tema_projek', 'theme', 'project_theme']),
    dimensi: str(row, ['dimensi', 'dimensions']),
    predikat,
    catatan: str(row, ['catatan', 'notes', 'deskripsi']),
  };
}

export function mapExtracurricular(row: Row): ExtracurricularRecord {
  const predRaw = str(row, ['predikat'], 'Baik');
  const predikat: ExtracurricularRecord['predikat'] =
    predRaw === 'Sangat Baik' || predRaw === 'Cukup' ? predRaw : 'Baik';
  return {
    id: str(row, ['id']),
    studentId: str(row, ['student_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    namaKegiatan: str(row, ['nama_kegiatan', 'activity_name', 'kegiatan']),
    pembina: str(row, ['pembina', 'coach']),
    predikat,
    keterangan: str(row, ['keterangan', 'description', 'catatan']),
  };
}

export function mapHomeroomNote(row: Row): HomeroomNoteRecord {
  const kepRaw = str(row, ['keputusan_kenaikan', 'decision'], 'Dalam Proses');
  const validKep: HomeroomNoteRecord['keputusanKenaikan'][] = [
    'Naik ke Tingkat Berikutnya',
    'Lulus',
    'Tetap di Tingkat',
    'Dalam Proses',
  ];
  const keputusanKenaikan = validKep.includes(kepRaw as any)
    ? (kepRaw as HomeroomNoteRecord['keputusanKenaikan'])
    : 'Dalam Proses';

  return {
    id: str(row, ['id']),
    studentId: str(row, ['student_id']),
    academicYearId: nullableStr(row, ['academic_year_id']),
    semester: normalizeSemester(str(row, ['semester'], 'Ganjil')),
    catatan: str(row, ['catatan', 'notes']),
    keputusanKenaikan,
  };
}

export function mapReportSettings(row: Row): ReportSettings {
  return {
    id: nullableStr(row, ['id']) ?? undefined,
    namaSekolah: str(row, ['nama_sekolah', 'school_name'], defaultSettingsFallback.namaSekolah),
    npsn: str(row, ['npsn'], defaultSettingsFallback.npsn),
    jenjang: str(row, ['jenjang'], defaultSettingsFallback.jenjang),
    programKeahlian: str(
      row,
      ['program_keahlian', 'major'],
      defaultSettingsFallback.programKeahlian
    ),
    kurikulum: str(row, ['kurikulum', 'curriculum'], defaultSettingsFallback.kurikulum),
    alamatSekolah: str(
      row,
      ['alamat_sekolah', 'address'],
      defaultSettingsFallback.alamatSekolah
    ),
    kota: str(row, ['kota', 'city'], defaultSettingsFallback.kota),
    tahunPelajaran: str(
      row,
      ['tahun_pelajaran', 'academic_year'],
      defaultSettingsFallback.tahunPelajaran
    ),
    semesterAktif: normalizeSemester(str(row, ['semester_aktif', 'active_semester'], 'Ganjil')),
    namaKepalaSekolah: str(
      row,
      ['nama_kepala_sekolah', 'principal_name'],
      defaultSettingsFallback.namaKepalaSekolah
    ),
    nipKepalaSekolah: str(
      row,
      ['nip_kepala_sekolah', 'principal_nip'],
      defaultSettingsFallback.nipKepalaSekolah
    ),
    tanggalRapor: str(row, ['tanggal_rapor', 'report_date'], defaultSettingsFallback.tanggalRapor),
    tampilkanKKTP: bool(row, ['tampilkan_kktp', 'show_kktp'], true),
    tampilkanKokurikuler: bool(row, ['tampilkan_kokurikuler', 'show_cocurricular'], true),
    tampilkanEkstrakurikuler: bool(
      row,
      ['tampilkan_ekstrakurikuler', 'show_extracurricular'],
      true
    ),
    catatanResmiSekolah: str(
      row,
      ['catatan_resmi_sekolah', 'official_footer_note'],
      defaultSettingsFallback.catatanResmiSekolah
    ),
  };
}

export function formatShortTimestamp(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return iso ?? '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

export function mapActivityLog(row: Row): ActivityLog {
  const katRaw = str(row, ['kategori', 'category'], 'Pengaturan');
  const validKat: ActivityLog['kategori'][] = [
    'Nilai',
    'Siswa',
    'Guru',
    'Kelas',
    'Mapel',
    'Absensi',
    'Rapor',
    'Pengaturan',
  ];
  const kategori = validKat.includes(katRaw as any)
    ? (katRaw as ActivityLog['kategori'])
    : 'Pengaturan';

  return {
    id: str(row, ['id']),
    userId: nullableStr(row, ['user_id']),
    waktu: formatShortTimestamp(str(row, ['created_at', 'waktu'])),
    aktor: str(row, ['aktor', 'actor_name', 'actor'], 'Pengguna'),
    kategori,
    deskripsi: str(row, ['deskripsi', 'description', 'action']),
  };
}
