export type PageKey =
  | 'dashboard'
  | 'siswa'
  | 'guru'
  | 'kelas'
  | 'mapel'
  | 'nilai'
  | 'absensi'
  | 'kokurikuler'
  | 'ekstrakurikuler'
  | 'catatan'
  | 'pengaturan'
  | 'rapor';

export type SemesterType = 'Ganjil' | 'Genap';
export type TingkatKelas = 'X' | 'XI' | 'XII';
export type KelompokMapel = 'Umum' | 'Kejuruan' | 'Muatan Lokal';

export type UserRole =
  | 'Administrator Kurikulum'
  | 'Kepala Sekolah'
  | 'Guru Mata Pelajaran'
  | 'Wali Kelas';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  teacherId: string | null;
}

export interface AuthUser {
  id: string;
  name: string;
  nip: string;
  email: string;
  role: UserRole;
  teacherId: string | null;
  kelasAmpuanId?: string;
  kelasAmpuan?: string;
}

export interface AcademicYear {
  id: string;
  tahunPelajaran: string;
  semester: SemesterType;
  isActive: boolean;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  kelasId: string;
  tempatLahir: string;
  tanggalLahir: string;
  agama: string;
  alamat: string;
  namaOrtu: string;
  teleponOrtu: string;
  status: 'Aktif' | 'Pindah' | 'Lulus';
}

export interface Teacher {
  id: string;
  nip: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  jabatan: string;
  bidangStudi: string;
  email: string;
  telepon: string;
  status: 'Tetap' | 'Honorer' | 'Tamu Industri';
}

export interface SchoolClass {
  id: string;
  namaKelas: string;
  tingkat: TingkatKelas;
  programKeahlian: string;
  waliKelasId: string | null;
  academicYearId: string | null;
  ruang: string;
  kapasitas: number;
}

export interface Subject {
  id: string;
  kode: string;
  nama: string;
  kelompok: KelompokMapel;
  tingkat: TingkatKelas[];
  guruId: string | null;
  kktp: number;
  jpPerMinggu: number;
  capaianPembelajaran: string;
}

export interface TeachingAssignment {
  id: string;
  teacherId: string;
  subjectId: string;
  classId: string;
  academicYearId: string | null;
  semester: SemesterType;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  subjectId: string;
  academicYearId: string | null;
  semester: SemesterType;
  formatif: number | null;
  sumatifLingkup: number | null;
  sumatifAkhir: number | null;
  nilaiAkhir: number | null;
  deskripsi: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  academicYearId: string | null;
  semester: SemesterType;
  sakit: number;
  izin: number;
  alpha: number;
  hariEfektif: number;
}

export interface CocurricularRecord {
  id: string;
  studentId: string;
  academicYearId: string | null;
  semester: SemesterType;
  temaProjek: string;
  dimensi: string;
  predikat:
    | 'Sangat Berkembang'
    | 'Berkembang Sesuai Harapan'
    | 'Sedang Berkembang'
    | 'Mulai Berkembang';
  catatan: string;
}

export interface ExtracurricularRecord {
  id: string;
  studentId: string;
  academicYearId: string | null;
  semester: SemesterType;
  namaKegiatan: string;
  pembina: string;
  predikat: 'Sangat Baik' | 'Baik' | 'Cukup';
  keterangan: string;
}

export interface HomeroomNoteRecord {
  id: string;
  studentId: string;
  academicYearId: string | null;
  semester: SemesterType;
  catatan: string;
  keputusanKenaikan:
    | 'Naik ke Tingkat Berikutnya'
    | 'Lulus'
    | 'Tetap di Tingkat'
    | 'Dalam Proses';
}

export interface ReportSettings {
  id?: string;
  namaSekolah: string;
  npsn: string;
  jenjang: string;
  programKeahlian: string;
  kurikulum: string;
  alamatSekolah: string;
  kota: string;
  tahunPelajaran: string;
  semesterAktif: SemesterType;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  tanggalRapor: string;
  tampilkanKKTP: boolean;
  tampilkanKokurikuler: boolean;
  tampilkanEkstrakurikuler: boolean;
  catatanResmiSekolah: string;
}

export interface ActivityLog {
  id: string;
  userId?: string | null;
  waktu: string;
  aktor: string;
  kategori: 'Nilai' | 'Siswa' | 'Guru' | 'Kelas' | 'Mapel' | 'Absensi' | 'Rapor' | 'Pengaturan';
  deskripsi: string;
}
