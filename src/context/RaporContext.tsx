import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AcademicYear,
  ActivityLog,
  AttendanceRecord,
  AuthUser,
  CocurricularRecord,
  ExtracurricularRecord,
  GradeRecord,
  HomeroomNoteRecord,
  PageKey,
  Profile,
  ReportSettings,
  SchoolClass,
  SemesterType,
  Student,
  Subject,
  Teacher,
  TeachingAssignment,
} from '../types/rapor';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  defaultSettingsFallback,
  mapAcademicYear,
  mapActivityLog,
  mapAttendance,
  mapClass,
  mapCocurricular,
  mapExtracurricular,
  mapGrade,
  mapHomeroomNote,
  mapProfile,
  mapReportSettings,
  mapStudent,
  mapSubject,
  mapTeacher,
  mapTeachingAssignment,
} from '../lib/supabaseMappers';
import { buildAutoDeskripsi, canAccessPage } from '../utils/raporHelpers';

interface DatabaseState {
  academicYears: AcademicYear[];
  profiles: Profile[];
  students: Student[];
  teachers: Teacher[];
  classes: SchoolClass[];
  subjects: Subject[];
  teachingAssignments: TeachingAssignment[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  cocurriculars: CocurricularRecord[];
  extracurriculars: ExtracurricularRecord[];
  homeroomNotes: HomeroomNoteRecord[];
  settings: ReportSettings;
  activityLogs: ActivityLog[];
}

const emptyState: DatabaseState = {
  academicYears: [],
  profiles: [],
  students: [],
  teachers: [],
  classes: [],
  subjects: [],
  teachingAssignments: [],
  grades: [],
  attendance: [],
  cocurriculars: [],
  extracurriculars: [],
  homeroomNotes: [],
  settings: defaultSettingsFallback,
  activityLogs: [],
};

interface RaporContextValue extends DatabaseState {
  currentUser: AuthUser | null;
  isAuthLoading: boolean;
  isDataLoading: boolean;
  dataError: string | null;
  activePage: PageKey;
  activeSemester: SemesterType;
  activeAcademicYearId: string | null;
  toastMessage: string | null;
  setActivePage: (page: PageKey) => void;
  setActiveSemester: (semester: SemesterType) => void;
  signInWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshAllData: () => Promise<void>;
  showToast: (msg: string, isError?: boolean) => void;
  addStudent: (student: Omit<Student, 'id'>) => Promise<boolean>;
  updateStudent: (student: Student) => Promise<boolean>;
  deleteStudent: (id: string) => Promise<boolean>;
  addTeacher: (teacher: Omit<Teacher, 'id'>) => Promise<boolean>;
  updateTeacher: (teacher: Teacher) => Promise<boolean>;
  deleteTeacher: (id: string) => Promise<boolean>;
  addClass: (cls: Omit<SchoolClass, 'id'>) => Promise<boolean>;
  updateClass: (cls: SchoolClass) => Promise<boolean>;
  deleteClass: (id: string) => Promise<boolean>;
  addSubject: (subject: Omit<Subject, 'id'>) => Promise<boolean>;
  updateSubject: (subject: Subject) => Promise<boolean>;
  deleteSubject: (id: string) => Promise<boolean>;
  addTeachingAssignment: (assignment: Omit<TeachingAssignment, 'id'>) => Promise<boolean>;
  deleteTeachingAssignment: (id: string) => Promise<boolean>;
  bulkUpsertGrades: (gradesList: Omit<GradeRecord, 'id' | 'updatedAt'>[]) => Promise<boolean>;
  upsertAttendanceBatch: (records: Omit<AttendanceRecord, 'id'>[]) => Promise<boolean>;
  upsertCocurricular: (record: Omit<CocurricularRecord, 'id'>) => Promise<boolean>;
  addExtracurricular: (record: Omit<ExtracurricularRecord, 'id'>) => Promise<boolean>;
  updateExtracurricular: (record: ExtracurricularRecord) => Promise<boolean>;
  deleteExtracurricular: (id: string) => Promise<boolean>;
  upsertHomeroomNoteBatch: (records: Omit<HomeroomNoteRecord, 'id'>[]) => Promise<boolean>;
  updateSettings: (nextSettings: ReportSettings) => Promise<boolean>;
  addAcademicYear: (ay: Omit<AcademicYear, 'id'>) => Promise<boolean>;
  setActiveAcademicYear: (id: string) => Promise<boolean>;
  logActivity: (kategori: ActivityLog['kategori'], deskripsi: string, actorOverride?: string) => Promise<void>;
}

const RaporContext = createContext<RaporContextValue | undefined>(undefined);

export function RaporProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DatabaseState>(emptyState);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isDataLoading, setIsDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [activePage, setActivePageState] = useState<PageKey>('dashboard');
  const [activeSemester, setActiveSemester] = useState<SemesterType>('Ganjil');
  const [activeAcademicYearId, setActiveAcademicYearId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const setActivePage = useCallback(
    (page: PageKey) => {
      if (currentUser && !canAccessPage(currentUser.role, page)) {
        showToast('Peran Anda tidak memiliki akses ke halaman tersebut.');
        return;
      }
      setActivePageState(page);
    },
    [currentUser, showToast]
  );

  const fetchAllTables = useCallback(
    async (authUid: string, authEmail: string) => {
      if (!supabase) return null;
      setIsDataLoading(true);
      setDataError(null);

      try {
        // 1. Fetch user profile by id = auth.uid()
        const { data: profileRow, error: profileErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUid)
          .single();

        if (profileErr || !profileRow) {
          throw new Error(
            profileErr?.message ||
              'Data profil pengguna tidak ditemukan di tabel profiles (id = auth.uid()).'
          );
        }

        const profile = mapProfile(profileRow);

        // 2. Fetch remaining 13 tables in parallel
        const [
          ayRes,
          teachersRes,
          classesRes,
          studentsRes,
          subjectsRes,
          assignRes,
          gradesRes,
          attRes,
          cocRes,
          eksRes,
          notesRes,
          settingsRes,
          logsRes,
          profilesRes,
        ] = await Promise.all([
          supabase.from('academic_years').select('*'),
          supabase.from('teachers').select('*'),
          supabase.from('classes').select('*'),
          supabase.from('students').select('*'),
          supabase.from('subjects').select('*'),
          supabase.from('teaching_assignments').select('*'),
          supabase.from('grades').select('*'),
          supabase.from('attendance').select('*'),
          supabase.from('cocurricular_records').select('*'),
          supabase.from('extracurricular_records').select('*'),
          supabase.from('homeroom_notes').select('*'),
          supabase.from('report_settings').select('*').limit(1),
          supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(30),
          supabase.from('profiles').select('*'),
        ]);

        const firstFatal = [
          ayRes.error,
          teachersRes.error,
          classesRes.error,
          studentsRes.error,
          subjectsRes.error,
          assignRes.error,
          gradesRes.error,
          attRes.error,
          cocRes.error,
          eksRes.error,
          notesRes.error,
          settingsRes.error,
        ].find(Boolean);

        if (firstFatal) {
          setDataError(`Sebagian kueri Supabase mengalami kendala: ${firstFatal.message}`);
        }

        const academicYears = (ayRes.data ?? []).map(mapAcademicYear);
        const teachers = (teachersRes.data ?? []).map(mapTeacher);
        const classes = (classesRes.data ?? []).map(mapClass);
        const students = (studentsRes.data ?? []).map(mapStudent);
        const subjects = (subjectsRes.data ?? []).map(mapSubject);
        const teachingAssignments = (assignRes.data ?? []).map(mapTeachingAssignment);
        const grades = (gradesRes.data ?? []).map(mapGrade);
        const attendance = (attRes.data ?? []).map(mapAttendance);
        const cocurriculars = (cocRes.data ?? []).map(mapCocurricular);
        const extracurriculars = (eksRes.data ?? []).map(mapExtracurricular);
        const homeroomNotes = (notesRes.data ?? []).map(mapHomeroomNote);
        const settings =
          settingsRes.data && settingsRes.data.length > 0
            ? mapReportSettings(settingsRes.data[0])
            : defaultSettingsFallback;
        const activityLogs = (logsRes.data ?? []).map(mapActivityLog);
        const profiles = (profilesRes.data ?? [profileRow]).map(mapProfile);

        // Resolve linked teacher & homeroom class
        const linkedTeacher = profile.teacherId
          ? teachers.find((t) => t.id === profile.teacherId)
          : undefined;
        const homeroomClass = profile.teacherId
          ? classes.find((c) => c.waliKelasId === profile.teacherId)
          : undefined;

        const resolvedUser: AuthUser = {
          id: authUid,
          name: linkedTeacher?.nama || profile.fullName || authEmail,
          nip: linkedTeacher?.nip || '-',
          email: profile.email || authEmail,
          role: profile.role,
          teacherId: profile.teacherId,
          kelasAmpuanId: homeroomClass?.id,
          kelasAmpuan: homeroomClass?.namaKelas,
        };

        const activeAy = academicYears.find((y) => y.isActive) ?? academicYears[0] ?? null;
        if (activeAy) {
          setActiveAcademicYearId(activeAy.id);
          setActiveSemester(activeAy.semester);
        } else {
          setActiveSemester(settings.semesterAktif);
        }

        setState({
          academicYears,
          profiles,
          teachers,
          classes,
          students,
          subjects,
          teachingAssignments,
          grades,
          attendance,
          cocurriculars,
          extracurriculars,
          homeroomNotes,
          settings: activeAy
            ? {
                ...settings,
                tahunPelajaran: activeAy.tahunPelajaran,
                semesterAktif: activeAy.semester,
              }
            : settings,
          activityLogs,
        });

        setCurrentUser(resolvedUser);
        return resolvedUser;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memuat data dari Supabase.';
        setDataError(message);
        return null;
      } finally {
        setIsDataLoading(false);
      }
    },
    []
  );

  // Initialize session on mount
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setIsAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        await fetchAllTables(data.session.user.id, data.session.user.email ?? '');
      }
      if (mounted) setIsAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setCurrentUser(null);
        setState(emptyState);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchAllTables]);

  const logActivity = useCallback(
    async (kategori: ActivityLog['kategori'], deskripsi: string, actorOverride?: string) => {
      if (!supabase) return;
      const aktor = actorOverride ?? currentUser?.name ?? 'Pengguna';
      const { data, error } = await supabase
        .from('activity_logs')
        .insert({
          user_id: currentUser?.id ?? null,
          aktor,
          kategori,
          deskripsi,
        })
        .select()
        .single();

      if (!error && data) {
        setState((prev) => ({
          ...prev,
          activityLogs: [mapActivityLog(data), ...prev.activityLogs].slice(0, 30),
        }));
      }
    },
    [currentUser]
  );

  const signInWithSupabase = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error:
          'Konfigurasi Supabase belum lengkap. Pastikan VITE_SUPABASE_ANON_KEY telah diisi di Secrets / Environment Variables.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: error?.message || 'Email atau kata sandi tidak valid.',
      };
    }

    const loadedUser = await fetchAllTables(data.user.id, data.user.email ?? email.trim());
    if (!loadedUser) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error:
          'Login berhasil di Auth, tetapi profil tidak ditemukan pada tabel profiles (id = auth.uid()). Hubungi Administrator Kurikulum.',
      };
    }

    setActivePageState('dashboard');
    await supabase.from('activity_logs').insert({
      user_id: loadedUser.id,
      aktor: loadedUser.name,
      kategori: 'Pengaturan',
      deskripsi: `${loadedUser.name} masuk sebagai ${loadedUser.role}`,
    });

    return { ok: true };
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setState(emptyState);
    setActivePageState('dashboard');
  };

  const refreshAllData = async () => {
    if (currentUser) {
      await fetchAllTables(currentUser.id, currentUser.email);
      showToast('Data berhasil disinkronkan ulang dari Supabase.');
    }
  };

  // --- CRUD OPERATIONS ---

  const addStudent = async (student: Omit<Student, 'id'>): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('students')
      .insert({
        nis: student.nis,
        nisn: student.nisn,
        nama: student.nama,
        jenis_kelamin: student.jenisKelamin,
        kelas_id: student.kelasId,
        tempat_lahir: student.tempatLahir,
        tanggal_lahir: student.tanggalLahir,
        agama: student.agama,
        alamat: student.alamat,
        nama_ortu: student.namaOrtu,
        telepon_ortu: student.teleponOrtu,
        status: student.status,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah siswa: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapStudent(data);
    setState((prev) => ({ ...prev, students: [mapped, ...prev.students] }));
    await logActivity('Siswa', `Menambahkan siswa baru: ${mapped.nama} (${mapped.nis})`);
    showToast(`Data siswa "${mapped.nama}" tersimpan ke Supabase.`);
    return true;
  };

  const updateStudent = async (student: Student): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('students')
      .update({
        nis: student.nis,
        nisn: student.nisn,
        nama: student.nama,
        jenis_kelamin: student.jenisKelamin,
        kelas_id: student.kelasId,
        tempat_lahir: student.tempatLahir,
        tanggal_lahir: student.tanggalLahir,
        agama: student.agama,
        alamat: student.alamat,
        nama_ortu: student.namaOrtu,
        telepon_ortu: student.teleponOrtu,
        status: student.status,
      })
      .eq('id', student.id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal memperbarui siswa: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapStudent(data);
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === mapped.id ? mapped : s)),
    }));
    await logActivity('Siswa', `Memperbarui biodata siswa: ${mapped.nama}`);
    showToast(`Data siswa "${mapped.nama}" berhasil diperbarui.`);
    return true;
  };

  const deleteStudent = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const target = state.students.find((s) => s.id === id);
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus siswa: ${error.message}`);
      return false;
    }

    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      grades: prev.grades.filter((g) => g.studentId !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      cocurriculars: prev.cocurriculars.filter((c) => c.studentId !== id),
      extracurriculars: prev.extracurriculars.filter((e) => e.studentId !== id),
      homeroomNotes: prev.homeroomNotes.filter((n) => n.studentId !== id),
    }));
    await logActivity('Siswa', `Menghapus data siswa: ${target?.nama ?? id}`);
    showToast('Data siswa berhasil dihapus dari database.');
    return true;
  };

  const addTeacher = async (teacher: Omit<Teacher, 'id'>): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('teachers')
      .insert({
        nip: teacher.nip,
        nama: teacher.nama,
        jenis_kelamin: teacher.jenisKelamin,
        jabatan: teacher.jabatan,
        bidang_studi: teacher.bidangStudi,
        email: teacher.email,
        telepon: teacher.telepon,
        status: teacher.status,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah guru: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapTeacher(data);
    setState((prev) => ({ ...prev, teachers: [mapped, ...prev.teachers] }));
    await logActivity('Guru', `Menambahkan data guru: ${mapped.nama}`);
    showToast(`Data guru "${mapped.nama}" berhasil disimpan.`);
    return true;
  };

  const updateTeacher = async (teacher: Teacher): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('teachers')
      .update({
        nip: teacher.nip,
        nama: teacher.nama,
        jenis_kelamin: teacher.jenisKelamin,
        jabatan: teacher.jabatan,
        bidang_studi: teacher.bidangStudi,
        email: teacher.email,
        telepon: teacher.telepon,
        status: teacher.status,
      })
      .eq('id', teacher.id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal memperbarui guru: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapTeacher(data);
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === mapped.id ? mapped : t)),
    }));
    await logActivity('Guru', `Memperbarui data guru: ${mapped.nama}`);
    showToast(`Data guru "${mapped.nama}" berhasil diperbarui.`);
    return true;
  };

  const deleteTeacher = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const target = state.teachers.find((t) => t.id === id);
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus guru: ${error.message}`);
      return false;
    }
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
    }));
    await logActivity('Guru', `Menghapus data guru: ${target?.nama ?? id}`);
    showToast('Data guru berhasil dihapus.');
    return true;
  };

  const addClass = async (cls: Omit<SchoolClass, 'id'>): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('classes')
      .insert({
        nama_kelas: cls.namaKelas,
        tingkat: cls.tingkat,
        program_keahlian: cls.programKeahlian,
        wali_kelas_id: cls.waliKelasId || null,
        academic_year_id: cls.academicYearId ?? activeAcademicYearId,
        ruang: cls.ruang,
        kapasitas: cls.kapasitas,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah kelas: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapClass(data);
    setState((prev) => ({ ...prev, classes: [...prev.classes, mapped] }));
    await logActivity('Kelas', `Menambahkan rombongan belajar: ${mapped.namaKelas}`);
    showToast(`Kelas "${mapped.namaKelas}" berhasil disimpan.`);
    return true;
  };

  const updateClass = async (cls: SchoolClass): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('classes')
      .update({
        nama_kelas: cls.namaKelas,
        tingkat: cls.tingkat,
        program_keahlian: cls.programKeahlian,
        wali_kelas_id: cls.waliKelasId || null,
        academic_year_id: cls.academicYearId ?? activeAcademicYearId,
        ruang: cls.ruang,
        kapasitas: cls.kapasitas,
      })
      .eq('id', cls.id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal memperbarui kelas: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapClass(data);
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === mapped.id ? mapped : c)),
    }));
    await logActivity('Kelas', `Memperbarui rombongan belajar: ${mapped.namaKelas}`);
    showToast(`Data kelas "${mapped.namaKelas}" berhasil diperbarui.`);
    return true;
  };

  const deleteClass = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const target = state.classes.find((c) => c.id === id);
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus kelas: ${error.message}`);
      return false;
    }
    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
    }));
    await logActivity('Kelas', `Menghapus rombongan belajar: ${target?.namaKelas ?? id}`);
    showToast('Data kelas berhasil dihapus.');
    return true;
  };

  const addSubject = async (subject: Omit<Subject, 'id'>): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('subjects')
      .insert({
        kode: subject.kode,
        nama: subject.nama,
        kelompok: subject.kelompok,
        tingkat: subject.tingkat,
        guru_id: subject.guruId || null,
        kktp: subject.kktp,
        jp_per_minggu: subject.jpPerMinggu,
        capaian_pembelajaran: subject.capaianPembelajaran,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah mapel: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapSubject(data);
    setState((prev) => ({ ...prev, subjects: [...prev.subjects, mapped] }));
    await logActivity('Mapel', `Menambahkan mata pelajaran: ${mapped.nama}`);
    showToast(`Mata pelajaran "${mapped.nama}" berhasil disimpan.`);
    return true;
  };

  const updateSubject = async (subject: Subject): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('subjects')
      .update({
        kode: subject.kode,
        nama: subject.nama,
        kelompok: subject.kelompok,
        tingkat: subject.tingkat,
        guru_id: subject.guruId || null,
        kktp: subject.kktp,
        jp_per_minggu: subject.jpPerMinggu,
        capaian_pembelajaran: subject.capaianPembelajaran,
      })
      .eq('id', subject.id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal memperbarui mapel: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapSubject(data);
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((m) => (m.id === mapped.id ? mapped : m)),
    }));
    await logActivity('Mapel', `Memperbarui mata pelajaran: ${mapped.nama}`);
    showToast(`Mata pelajaran "${mapped.nama}" berhasil diperbarui.`);
    return true;
  };

  const deleteSubject = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const target = state.subjects.find((m) => m.id === id);
    const { error } = await supabase.from('subjects').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus mapel: ${error.message}`);
      return false;
    }
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((m) => m.id !== id),
      grades: prev.grades.filter((g) => g.subjectId !== id),
    }));
    await logActivity('Mapel', `Menghapus mata pelajaran: ${target?.nama ?? id}`);
    showToast('Mata pelajaran berhasil dihapus.');
    return true;
  };

  const addTeachingAssignment = async (
    assignment: Omit<TeachingAssignment, 'id'>
  ): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('teaching_assignments')
      .insert({
        teacher_id: assignment.teacherId,
        subject_id: assignment.subjectId,
        class_id: assignment.classId,
        academic_year_id: assignment.academicYearId ?? activeAcademicYearId,
        semester: assignment.semester,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menyimpan penugasan mengajar: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapTeachingAssignment(data);
    setState((prev) => ({
      ...prev,
      teachingAssignments: [...prev.teachingAssignments, mapped],
    }));
    await logActivity('Mapel', 'Menambahkan penugasan mengajar guru pada rombel');
    showToast('Penugasan mengajar berhasil disimpan.');
    return true;
  };

  const deleteTeachingAssignment = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const { error } = await supabase.from('teaching_assignments').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus penugasan mengajar: ${error.message}`);
      return false;
    }
    setState((prev) => ({
      ...prev,
      teachingAssignments: prev.teachingAssignments.filter((a) => a.id !== id),
    }));
    await logActivity('Mapel', 'Menghapus penugasan mengajar guru');
    showToast('Penugasan mengajar dihapus.');
    return true;
  };

  const bulkUpsertGrades = async (
    gradesList: Omit<GradeRecord, 'id' | 'updatedAt'>[]
  ): Promise<boolean> => {
    if (!supabase || gradesList.length === 0) return false;

    const savedRecords: GradeRecord[] = [];

    for (const item of gradesList) {
      const subj = state.subjects.find((s) => s.id === item.subjectId);
      const autoDesc =
        item.deskripsi.trim() ||
        (subj ? buildAutoDeskripsi(subj.nama, item.nilaiAkhir, subj.capaianPembelajaran) : '');

      const existing = state.grades.find(
        (g) =>
          g.studentId === item.studentId &&
          g.subjectId === item.subjectId &&
          g.semester === item.semester
      );

      const dbPayload = {
        student_id: item.studentId,
        subject_id: item.subjectId,
        academic_year_id: item.academicYearId ?? activeAcademicYearId,
        semester: item.semester,
        formatif: item.formatif,
        sumatif_lingkup: item.sumatifLingkup,
        sumatif_akhir: item.sumatifAkhir,
        nilai_akhir: item.nilaiAkhir,
        deskripsi: autoDesc,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = existing
        ? await supabase.from('grades').update(dbPayload).eq('id', existing.id).select().single()
        : await supabase.from('grades').insert(dbPayload).select().single();

      if (error || !data) {
        showToast(`Gagal menyimpan nilai: ${error?.message ?? 'Kesalahan database'}`);
        return false;
      }
      savedRecords.push(mapGrade(data));
    }

    setState((prev) => {
      const map = new Map<string, GradeRecord>();
      prev.grades.forEach((g) => map.set(g.id, g));
      savedRecords.forEach((r) => map.set(r.id, r));
      return { ...prev, grades: Array.from(map.values()) };
    });

    const firstSubj = state.subjects.find((s) => s.id === gradesList[0]?.subjectId);
    await logActivity(
      'Nilai',
      `Menyimpan ${savedRecords.length} entri nilai ${firstSubj?.nama ?? 'mata pelajaran'} (Semester ${gradesList[0].semester})`
    );
    showToast('Perubahan nilai berhasil disimpan ke Supabase.');
    return true;
  };

  const upsertAttendanceBatch = async (
    records: Omit<AttendanceRecord, 'id'>[]
  ): Promise<boolean> => {
    if (!supabase || records.length === 0) return false;
    const saved: AttendanceRecord[] = [];

    for (const rec of records) {
      const existing = state.attendance.find(
        (a) => a.studentId === rec.studentId && a.semester === rec.semester
      );
      const dbPayload = {
        student_id: rec.studentId,
        academic_year_id: rec.academicYearId ?? activeAcademicYearId,
        semester: rec.semester,
        sakit: rec.sakit,
        izin: rec.izin,
        alpha: rec.alpha,
        hari_efektif: rec.hariEfektif,
      };
      const { data, error } = existing
        ? await supabase
            .from('attendance')
            .update(dbPayload)
            .eq('id', existing.id)
            .select()
            .single()
        : await supabase.from('attendance').insert(dbPayload).select().single();

      if (error || !data) {
        showToast(`Gagal menyimpan absensi: ${error?.message ?? 'Kesalahan database'}`);
        return false;
      }
      saved.push(mapAttendance(data));
    }

    setState((prev) => {
      const map = new Map<string, AttendanceRecord>();
      prev.attendance.forEach((a) => map.set(a.id, a));
      saved.forEach((s) => map.set(s.id, s));
      return { ...prev, attendance: Array.from(map.values()) };
    });

    await logActivity('Absensi', `Menyimpan rekap absensi (${saved.length} siswa) Semester ${records[0].semester}`);
    showToast('Rekap absensi berhasil disimpan ke Supabase.');
    return true;
  };

  const upsertCocurricular = async (
    record: Omit<CocurricularRecord, 'id'>
  ): Promise<boolean> => {
    if (!supabase) return false;
    const existing = state.cocurriculars.find(
      (c) => c.studentId === record.studentId && c.semester === record.semester
    );
    const dbPayload = {
      student_id: record.studentId,
      academic_year_id: record.academicYearId ?? activeAcademicYearId,
      semester: record.semester,
      tema_projek: record.temaProjek,
      dimensi: record.dimensi,
      predikat: record.predikat,
      catatan: record.catatan,
    };

    const { data, error } = existing
      ? await supabase
          .from('cocurricular_records')
          .update(dbPayload)
          .eq('id', existing.id)
          .select()
          .single()
      : await supabase.from('cocurricular_records').insert(dbPayload).select().single();

    if (error || !data) {
      showToast(`Gagal menyimpan kokurikuler: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapCocurricular(data);
    setState((prev) => {
      const exists = prev.cocurriculars.some((c) => c.id === mapped.id);
      return {
        ...prev,
        cocurriculars: exists
          ? prev.cocurriculars.map((c) => (c.id === mapped.id ? mapped : c))
          : [...prev.cocurriculars, mapped],
      };
    });

    const student = state.students.find((s) => s.id === record.studentId);
    await logActivity(
      'Rapor',
      `Memperbarui capaian kokurikuler untuk ${student?.nama ?? 'siswa'} (Semester ${record.semester})`
    );
    showToast('Data kokurikuler berhasil disimpan.');
    return true;
  };

  const addExtracurricular = async (
    record: Omit<ExtracurricularRecord, 'id'>
  ): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('extracurricular_records')
      .insert({
        student_id: record.studentId,
        academic_year_id: record.academicYearId ?? activeAcademicYearId,
        semester: record.semester,
        nama_kegiatan: record.namaKegiatan,
        pembina: record.pembina,
        predikat: record.predikat,
        keterangan: record.keterangan,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah ekstrakurikuler: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapExtracurricular(data);
    setState((prev) => ({
      ...prev,
      extracurriculars: [mapped, ...prev.extracurriculars],
    }));
    const student = state.students.find((s) => s.id === record.studentId);
    await logActivity(
      'Rapor',
      `Menambahkan ekstrakurikuler ${record.namaKegiatan} untuk ${student?.nama ?? 'siswa'}`
    );
    showToast('Data ekstrakurikuler berhasil disimpan.');
    return true;
  };

  const updateExtracurricular = async (record: ExtracurricularRecord): Promise<boolean> => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from('extracurricular_records')
      .update({
        student_id: record.studentId,
        academic_year_id: record.academicYearId ?? activeAcademicYearId,
        semester: record.semester,
        nama_kegiatan: record.namaKegiatan,
        pembina: record.pembina,
        predikat: record.predikat,
        keterangan: record.keterangan,
      })
      .eq('id', record.id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal memperbarui ekstrakurikuler: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapExtracurricular(data);
    setState((prev) => ({
      ...prev,
      extracurriculars: prev.extracurriculars.map((e) => (e.id === mapped.id ? mapped : e)),
    }));
    showToast('Data ekstrakurikuler berhasil diperbarui.');
    return true;
  };

  const deleteExtracurricular = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    const { error } = await supabase.from('extracurricular_records').delete().eq('id', id);
    if (error) {
      showToast(`Gagal menghapus ekstrakurikuler: ${error.message}`);
      return false;
    }
    setState((prev) => ({
      ...prev,
      extracurriculars: prev.extracurriculars.filter((e) => e.id !== id),
    }));
    showToast('Data ekstrakurikuler berhasil dihapus.');
    return true;
  };

  const upsertHomeroomNoteBatch = async (
    records: Omit<HomeroomNoteRecord, 'id'>[]
  ): Promise<boolean> => {
    if (!supabase || records.length === 0) return false;
    const saved: HomeroomNoteRecord[] = [];

    for (const rec of records) {
      const existing = state.homeroomNotes.find(
        (n) => n.studentId === rec.studentId && n.semester === rec.semester
      );
      const dbPayload = {
        student_id: rec.studentId,
        academic_year_id: rec.academicYearId ?? activeAcademicYearId,
        semester: rec.semester,
        catatan: rec.catatan,
        keputusan_kenaikan: rec.keputusanKenaikan,
      };
      const { data, error } = existing
        ? await supabase
            .from('homeroom_notes')
            .update(dbPayload)
            .eq('id', existing.id)
            .select()
            .single()
        : await supabase.from('homeroom_notes').insert(dbPayload).select().single();

      if (error || !data) {
        showToast(`Gagal menyimpan catatan wali kelas: ${error?.message ?? 'Kesalahan database'}`);
        return false;
      }
      saved.push(mapHomeroomNote(data));
    }

    setState((prev) => {
      const map = new Map<string, HomeroomNoteRecord>();
      prev.homeroomNotes.forEach((n) => map.set(n.id, n));
      saved.forEach((s) => map.set(s.id, s));
      return { ...prev, homeroomNotes: Array.from(map.values()) };
    });

    await logActivity('Rapor', `Menyimpan catatan wali kelas (${saved.length} siswa)`);
    showToast('Catatan wali kelas berhasil disimpan ke Supabase.');
    return true;
  };

  const updateSettings = async (nextSettings: ReportSettings): Promise<boolean> => {
    if (!supabase) return false;
    const dbPayload = {
      nama_sekolah: nextSettings.namaSekolah,
      npsn: nextSettings.npsn,
      jenjang: nextSettings.jenjang,
      program_keahlian: nextSettings.programKeahlian,
      kurikulum: nextSettings.kurikulum,
      alamat_sekolah: nextSettings.alamatSekolah,
      kota: nextSettings.kota,
      tahun_pelajaran: nextSettings.tahunPelajaran,
      semester_aktif: nextSettings.semesterAktif,
      nama_kepala_sekolah: nextSettings.namaKepalaSekolah,
      nip_kepala_sekolah: nextSettings.nipKepalaSekolah,
      tanggal_rapor: nextSettings.tanggalRapor,
      tampilkan_kktp: nextSettings.tampilkanKKTP,
      tampilkan_kokurikuler: nextSettings.tampilkanKokurikuler,
      tampilkan_ekstrakurikuler: nextSettings.tampilkanEkstrakurikuler,
      catatan_resmi_sekolah: nextSettings.catatanResmiSekolah,
    };

    const { data, error } = nextSettings.id
      ? await supabase
          .from('report_settings')
          .update(dbPayload)
          .eq('id', nextSettings.id)
          .select()
          .single()
      : await supabase.from('report_settings').insert(dbPayload).select().single();

    if (error || !data) {
      showToast(`Gagal menyimpan pengaturan rapor: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapReportSettings(data);
    setState((prev) => ({ ...prev, settings: mapped }));
    setActiveSemester(mapped.semesterAktif);
    await logActivity('Pengaturan', 'Memperbarui pengaturan identitas dan cetak rapor');
    showToast('Pengaturan rapor berhasil diperbarui di Supabase.');
    return true;
  };

  const addAcademicYear = async (ay: Omit<AcademicYear, 'id'>): Promise<boolean> => {
    if (!supabase) return false;
    if (ay.isActive) {
      await supabase.from('academic_years').update({ is_active: false }).eq('is_active', true);
    }
    const { data, error } = await supabase
      .from('academic_years')
      .insert({
        tahun_pelajaran: ay.tahunPelajaran,
        semester: ay.semester,
        is_active: ay.isActive,
      })
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal menambah tahun pelajaran: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapAcademicYear(data);
    setState((prev) => ({
      ...prev,
      academicYears: [
        mapped,
        ...prev.academicYears.map((y) => (ay.isActive ? { ...y, isActive: false } : y)),
      ],
    }));
    if (mapped.isActive) {
      setActiveAcademicYearId(mapped.id);
      setActiveSemester(mapped.semester);
    }
    await logActivity('Pengaturan', `Menambahkan tahun pelajaran ${mapped.tahunPelajaran} (${mapped.semester})`);
    showToast('Tahun pelajaran berhasil ditambahkan.');
    return true;
  };

  const setActiveAcademicYear = async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    await supabase.from('academic_years').update({ is_active: false }).eq('is_active', true);
    const { data, error } = await supabase
      .from('academic_years')
      .update({ is_active: true })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      showToast(`Gagal mengaktifkan tahun pelajaran: ${error?.message ?? 'Kesalahan database'}`);
      return false;
    }

    const mapped = mapAcademicYear(data);
    setState((prev) => ({
      ...prev,
      academicYears: prev.academicYears.map((y) => ({ ...y, isActive: y.id === mapped.id })),
      settings: {
        ...prev.settings,
        tahunPelajaran: mapped.tahunPelajaran,
        semesterAktif: mapped.semester,
      },
    }));
    setActiveAcademicYearId(mapped.id);
    setActiveSemester(mapped.semester);
    await logActivity('Pengaturan', `Mengaktifkan tahun pelajaran ${mapped.tahunPelajaran} (${mapped.semester})`);
    showToast(`Tahun pelajaran aktif: ${mapped.tahunPelajaran} · ${mapped.semester}`);
    return true;
  };

  return (
    <RaporContext.Provider
      value={{
        ...state,
        currentUser,
        isAuthLoading,
        isDataLoading,
        dataError,
        activePage,
        activeSemester,
        activeAcademicYearId,
        toastMessage,
        setActivePage,
        setActiveSemester,
        signInWithSupabase,
        logout,
        refreshAllData,
        showToast,
        addStudent,
        updateStudent,
        deleteStudent,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addClass,
        updateClass,
        deleteClass,
        addSubject,
        updateSubject,
        deleteSubject,
        addTeachingAssignment,
        deleteTeachingAssignment,
        bulkUpsertGrades,
        upsertAttendanceBatch,
        upsertCocurricular,
        addExtracurricular,
        updateExtracurricular,
        deleteExtracurricular,
        upsertHomeroomNoteBatch,
        updateSettings,
        addAcademicYear,
        setActiveAcademicYear,
        logActivity,
      }}
    >
      {children}
    </RaporContext.Provider>
  );
}

export function useRapor() {
  const ctx = useContext(RaporContext);
  if (!ctx) {
    throw new Error('useRapor harus digunakan di dalam RaporProvider');
  }
  return ctx;
}
