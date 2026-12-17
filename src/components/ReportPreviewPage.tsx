import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Users,
} from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import {
  AttendanceRecord,
  CocurricularRecord,
  ExtracurricularRecord,
  GradeRecord,
  HomeroomNoteRecord,
  ReportSettings,
  SchoolClass,
  SemesterType,
  Student,
  Subject,
  Teacher,
} from '../types/rapor';
import {
  formatStaffIdLabel,
  formatTanggalIndonesia,
  generateAndDownloadRaporPdf,
  openCoverPrintTab,
  openPrintBlobTab,
  RaporPrintPayload,
} from '../utils/raporPrint';

const SCHOOL_LOGO_URL =
  'https://gjcgqphszpdgbouhguht.supabase.co/storage/v1/object/public/school-assets/Logo%20BIC.png';

interface RaporDocumentProps {
  student: Student;
  schoolClass?: SchoolClass;
  waliKelas?: Teacher;
  subjects: Subject[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  cocurriculars: CocurricularRecord[];
  extracurriculars: ExtracurricularRecord[];
  homeroomNotes: HomeroomNoteRecord[];
  settings: ReportSettings;
  semester: SemesterType;
  isLast?: boolean;
}

function RaporDocument({
  student,
  schoolClass,
  waliKelas,
  subjects,
  grades,
  attendance,
  cocurriculars,
  extracurriculars,
  homeroomNotes,
  settings,
  semester,
  isLast = true,
}: RaporDocumentProps) {
  const applicableSubjects = useMemo(() => {
    if (!schoolClass) return subjects;
    return subjects.filter((m) => m.tingkat.includes(schoolClass.tingkat));
  }, [subjects, schoolClass]);

  const umumSubjects = applicableSubjects.filter((s) => s.kelompok === 'Umum');
  const kejuruanSubjects = applicableSubjects.filter((s) => s.kelompok === 'Kejuruan');
  const mulokSubjects = applicableSubjects.filter(
    (s) => s.kelompok !== 'Umum' && s.kelompok !== 'Kejuruan'
  );

  const studentAtt = attendance.find(
    (a) => a.studentId === student.id && a.semester === semester
  );
  const studentCoc = cocurriculars.find(
    (c) => c.studentId === student.id && c.semester === semester
  );
  const studentExts = extracurriculars.filter(
    (e) => e.studentId === student.id && e.semester === semester
  );
  const studentNote = homeroomNotes.find(
    (n) => n.studentId === student.id && n.semester === semester
  );

  const renderSubjectRows = (list: Subject[], startNo: number) =>
    list.map((sub, idx) => {
      const gr = grades.find(
        (g) =>
          g.studentId === student.id && g.subjectId === sub.id && g.semester === semester
      );
      return (
        <tr key={sub.id} className="align-top">
          <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] text-slate-600">
            {startNo + idx}
          </td>
          <td className="border border-slate-300 py-1.5 px-2.5 text-[11px] font-semibold text-slate-800">
            {sub.nama}
          </td>
          {settings.tampilkanKKTP && (
            <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] text-slate-600">
              {sub.kktp}
            </td>
          )}
          <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] font-bold text-[#0B2240]">
            {gr?.nilaiAkhir !== null && gr?.nilaiAkhir !== undefined ? gr.nilaiAkhir : '-'}
          </td>
          <td className="border border-slate-300 py-1.5 px-2.5 text-[11px] text-slate-700 leading-relaxed">
            {gr?.deskripsi || 'Capaian kompetensi belum diinput pada semester ini.'}
          </td>
        </tr>
      );
    });

  const colSpanCount = settings.tampilkanKKTP ? 5 : 4;

  return (
    <article
      className={`bg-white border border-slate-300 shadow-sm rounded-lg p-7 sm:p-10 max-w-[210mm] mx-auto text-slate-900 print-only-container ${
        !isLast ? 'print:break-after-page mb-8 print:mb-0' : ''
      }`}
    >
      {/* Header Kop Resmi Sekolah */}
      <header className="flex items-center justify-between gap-4 border-b-2 border-[#0B2240] pb-3.5">
        <div className="flex items-center gap-3.5">
          <img
            src={SCHOOL_LOGO_URL}
            alt="Lambang SMK Bhakti Insan Cendekia"
            className="w-14 h-14 object-contain shrink-0"
          />
          <div>
            <p className="text-[10px] font-bold tracking-wider uppercase text-sky-700">
              Laporan Hasil Belajar Peserta Didik ({settings.jenjang})
            </p>
            <h1 className="text-lg font-extrabold text-[#0B2240] tracking-tight leading-snug">
              {settings.namaSekolah}
            </h1>
            <p className="text-[11px] text-slate-600">{settings.alamatSekolah}</p>
            <p className="text-[10.5px] text-slate-500 mt-0.5">
              NPSN: <span className="font-mono font-semibold">{settings.npsn}</span> ·{' '}
              {settings.kurikulum}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-bold text-[#0B2240]">
            Tahun Pelajaran {settings.tahunPelajaran}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Semester {semester}</p>
        </div>
      </header>

      {/* Identitas Peserta Didik */}
      <section className="mt-4 bg-slate-50 border border-slate-300 rounded-md p-3.5 text-[11px]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Nama Peserta Didik</span>
            <span>:</span>
            <span className="font-bold text-[#0B2240]">{student.nama}</span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Kelas / Rombel</span>
            <span>:</span>
            <span className="font-bold text-slate-800">{schoolClass?.namaKelas ?? '-'}</span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">NIS / NISN</span>
            <span>:</span>
            <span className="font-mono text-slate-800">
              {student.nis} / {student.nisn}
            </span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Program Keahlian</span>
            <span>:</span>
            <span className="text-slate-800">
              {schoolClass?.programKeahlian ?? settings.programKeahlian}
            </span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Tempat, Tgl Lahir</span>
            <span>:</span>
            <span className="text-slate-800">
              {student.tempatLahir}, {formatTanggalIndonesia(student.tanggalLahir)}
            </span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Semester / Tahun</span>
            <span>:</span>
            <span className="text-slate-800">
              {semester} / {settings.tahunPelajaran}
            </span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Nama Orang Tua/Wali</span>
            <span>:</span>
            <span className="text-slate-800">{student.namaOrtu}</span>
          </div>
          <div className="grid grid-cols-[125px_8px_1fr]">
            <span className="text-slate-600">Fase Kurikulum</span>
            <span>:</span>
            <span className="text-slate-800">
              {schoolClass?.tingkat === 'X' ? 'Fase E' : 'Fase F'}
            </span>
          </div>
        </div>
      </section>

      {/* A. Nilai Akademik */}
      <section className="mt-4">
        <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
          A. Nilai dan Capaian Kompetensi Mata Pelajaran
        </h3>
        <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-[#0B2240] text-white">
              <th className="border border-slate-300 py-1.5 px-2 text-center w-9">No</th>
              <th className="border border-slate-300 py-1.5 px-2.5 text-left w-44">
                Mata Pelajaran
              </th>
              {settings.tampilkanKKTP && (
                <th className="border border-slate-300 py-1.5 px-2 text-center w-12">KKTP</th>
              )}
              <th className="border border-slate-300 py-1.5 px-2 text-center w-16">
                Nilai Akhir
              </th>
              <th className="border border-slate-300 py-1.5 px-2.5 text-left">
                Capaian Kompetensi
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={colSpanCount}
                className="border border-slate-300 bg-slate-100 py-1 px-2.5 font-bold text-[#0B2240]"
              >
                Kelompok Mata Pelajaran Umum
              </td>
            </tr>
            {renderSubjectRows(umumSubjects, 1)}

            <tr>
              <td
                colSpan={colSpanCount}
                className="border border-slate-300 bg-slate-100 py-1 px-2.5 font-bold text-[#0B2240]"
              >
                Kelompok Mata Pelajaran Kejuruan ({settings.programKeahlian})
              </td>
            </tr>
            {renderSubjectRows(kejuruanSubjects, umumSubjects.length + 1)}

            {mulokSubjects.length > 0 && (
              <>
                <tr>
                  <td
                    colSpan={colSpanCount}
                    className="border border-slate-300 bg-slate-100 py-1 px-2.5 font-bold text-[#0B2240]"
                  >
                    Kelompok Mata Pelajaran Muatan Lokal
                  </td>
                </tr>
                {renderSubjectRows(
                  mulokSubjects,
                  umumSubjects.length + kejuruanSubjects.length + 1
                )}
              </>
            )}
          </tbody>
        </table>
      </section>

      {/* B. Kokurikuler */}
      {settings.tampilkanKokurikuler && (
        <section className="mt-4 print-break-inside-avoid">
          <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">B. Kokurikuler</h3>
          <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-[#0B2240]">
                <th className="border border-slate-300 py-1.5 px-2.5 text-left w-56">
                  Tema &amp; Dimensi Profil Lulusan
                </th>
                <th className="border border-slate-300 py-1.5 px-2.5 text-left">
                  Deskripsi Capaian Kokurikuler
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="align-top">
                <td className="border border-slate-300 py-1.5 px-2.5">
                  <p className="font-bold text-slate-800">
                    {studentCoc?.temaProjek ??
                      'Kewirausahaan Digital: Membangun Toko Daring Berkelanjutan'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Dimensi:{' '}
                    {studentCoc?.dimensi ?? 'Kreativitas, Kolaborasi, dan Penalaran Kritis'}
                  </p>
                </td>
                <td className="border border-slate-300 py-1.5 px-2.5 text-slate-700 leading-relaxed">
                  {studentCoc?.catatan ??
                    'Deskripsi capaian kokurikuler belum diisi pada semester ini.'}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* C & D: Ekstrakurikuler dan Ketidakhadiran */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-4 print-break-inside-avoid">
        {settings.tampilkanEkstrakurikuler && (
          <section className="md:col-span-7">
            <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">C. Ekstrakurikuler</h3>
            <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-[#0B2240]">
                  <th className="border border-slate-300 py-1.5 px-2 text-center w-8">No</th>
                  <th className="border border-slate-300 py-1.5 px-2.5 text-left">Kegiatan</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-center w-20">
                    Predikat
                  </th>
                  <th className="border border-slate-300 py-1.5 px-2.5 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {studentExts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="border border-slate-300 py-2 px-2.5 text-center text-slate-500"
                    >
                      Tidak mengikuti kegiatan ekstrakurikuler tercatat pada semester ini.
                    </td>
                  </tr>
                ) : (
                  studentExts.map((ek, idx) => (
                    <tr key={ek.id} className="align-top">
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-mono">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 font-semibold text-slate-800">
                        {ek.namaKegiatan}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-bold text-[#0B2240]">
                        {ek.predikat}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2.5 text-slate-700">
                        {ek.keterangan}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        )}

        <section className={settings.tampilkanEkstrakurikuler ? 'md:col-span-5' : 'md:col-span-12'}>
          <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
            {settings.tampilkanEkstrakurikuler ? 'D.' : 'C.'} Ketidakhadiran
          </h3>
          <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
            <tbody>
              <tr>
                <td className="border border-slate-300 py-1.5 px-2.5 text-slate-700">Sakit</td>
                <td className="border border-slate-300 py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums w-24">
                  {studentAtt?.sakit ?? 0} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 py-1.5 px-2.5 text-slate-700">Izin</td>
                <td className="border border-slate-300 py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                  {studentAtt?.izin ?? 0} hari
                </td>
              </tr>
              <tr>
                <td className="border border-slate-300 py-1.5 px-2.5 text-slate-700">
                  Tanpa Keterangan
                </td>
                <td className="border border-slate-300 py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums">
                  {studentAtt?.alpha ?? 0} hari
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {/* E. Catatan Wali Kelas */}
      <section className="mt-4 print-break-inside-avoid">
        <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
          {settings.tampilkanEkstrakurikuler ? 'E.' : 'D.'} Catatan Wali Kelas
        </h3>
        <div className="border border-slate-300 rounded p-3 text-[11px] text-slate-700 min-h-[52px]">
          <p>
            {studentNote?.catatan ||
              'Terus tingkatkan semangat belajar, kedisiplinan, dan penguasaan kompetensi Bisnis Daring dan Pemasaran.'}
          </p>
          {studentNote && studentNote.keputusanKenaikan !== 'Dalam Proses' && (
            <p className="mt-1.5 pt-1.5 border-t border-slate-200 font-bold text-[#0B2240]">
              Keputusan Semester: {studentNote.keputusanKenaikan}
            </p>
          )}
        </div>
      </section>

      {/* Tanda Tangan */}
      <footer className="grid grid-cols-3 gap-6 mt-7 text-[11px] print-break-inside-avoid">
        <div>
          <p className="text-slate-600">Mengetahui,</p>
          <p className="font-semibold text-slate-800">Orang Tua / Wali</p>
          <div className="h-14" />
          <p className="font-bold text-slate-900 underline underline-offset-4">
            {student.namaOrtu}
          </p>
        </div>

        <div className="text-center">
          <p className="text-slate-600">Mengetahui,</p>
          <p className="font-semibold text-slate-800">Kepala {settings.namaSekolah}</p>
          <div className="h-14" />
          <p className="font-bold text-[#0B2240] underline underline-offset-4">
            {settings.namaKepalaSekolah}
          </p>
          <p className="font-mono text-[10px] text-slate-600 mt-0.5">
            {formatStaffIdLabel(settings.nipKepalaSekolah)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-slate-600">
            {settings.kota}, {formatTanggalIndonesia(settings.tanggalRapor)}
          </p>
          <p className="font-semibold text-slate-800">
            Wali Kelas {schoolClass?.namaKelas ?? ''}
          </p>
          <div className="h-14" />
          <p className="font-bold text-[#0B2240] underline underline-offset-4">
            {waliKelas?.nama ?? 'Wali Kelas'}
          </p>
          <p className="font-mono text-[10px] text-slate-600 mt-0.5">
            {formatStaffIdLabel(waliKelas?.nip)}
          </p>
        </div>
      </footer>
    </article>
  );
}

export function ReportPreviewPage() {
  const {
    currentUser,
    classes,
    students,
    teachers,
    subjects,
    grades,
    attendance,
    cocurriculars,
    extracurriculars,
    homeroomNotes,
    settings,
    activeSemester,
    addLog,
    showToast,
  } = useRapor();

  const availableClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser]);

  const [selectedClassId, setSelectedClassId] = useState<string>(availableClasses[0]?.id ?? '');
  const classStudents = useMemo(
    () => students.filter((s) => s.kelasId === selectedClassId),
    [students, selectedClassId]
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [printAllClass, setPrintAllClass] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const activeStudent = useMemo(() => {
    if (classStudents.length === 0) return undefined;
    return classStudents.find((s) => s.id === selectedStudentId) ?? classStudents[0];
  }, [classStudents, selectedStudentId]);

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const waliKelas = teachers.find((t) => t.id === selectedClass?.waliKelasId);

  const targetStudents = useMemo(() => {
    if (printAllClass) return classStudents;
    return activeStudent ? [activeStudent] : [];
  }, [printAllClass, classStudents, activeStudent]);

  const buildPayload = (): RaporPrintPayload => ({
    students: targetStudents,
    schoolClass: selectedClass,
    teachers,
    subjects,
    grades,
    attendance,
    cocurriculars,
    extracurriculars,
    homeroomNotes,
    settings,
    semester: activeSemester,
  });

  const handleDirectPrint = () => {
    if (targetStudents.length === 0) return;
    if (typeof addLog === 'function') {
      addLog(
        'Rapor',
        printAllClass
          ? `Mencetak rapor satu kelas (${selectedClass?.namaKelas}) Semester ${activeSemester}.`
          : `Mencetak rapor siswa ${activeStudent?.nama} (${selectedClass?.namaKelas}) Semester ${activeSemester}.`
      );
    }
    window.print();
  };

  const handleOpenPrintTab = () => {
    if (targetStudents.length === 0) return;
    const res = openPrintBlobTab(buildPayload());
    if (!res.opened && typeof showToast === 'function') {
      showToast('Pop-up diblokir browser. Gunakan tombol Unduh PDF di sebelahnya.');
    }
  };

  const handlePrintCover = () => {
    if (targetStudents.length === 0) return;
    openCoverPrintTab(buildPayload());
  };

  const handleDownloadPdf = () => {
    if (targetStudents.length === 0 || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const filename = generateAndDownloadRaporPdf(buildPayload());
      if (typeof showToast === 'function') {
        showToast(`Berhasil mengunduh ${filename}`);
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="no-print bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Kelas / Rombel
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedStudentId('');
              }}
              className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B2240]"
            >
              {availableClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.namaKelas} — {cls.programKeahlian}
                </option>
              ))}
            </select>
          </div>

          {!printAllClass && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Pilih Peserta Didik
              </label>
              <select
                value={activeStudent?.id ?? ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-800 min-w-[220px] focus:outline-none focus:ring-2 focus:ring-[#0B2240]"
              >
                {classStudents.map((st, i) => (
                  <option key={st.id} value={st.id}>
                    {i + 1}. {st.nama} ({st.nis})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={printAllClass}
                onChange={(e) => setPrintAllClass(e.target.checked)}
                className="rounded border-slate-300 text-[#0B2240] focus:ring-[#0B2240]"
              />
              <Users className="w-3.5 h-3.5 text-slate-500" />
              Cetak Satu Kelas ({classStudents.length} siswa)
            </label>
          </div>
        </div>

        {/* Tombol Aksi Cetak & PDF */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintCover}
            disabled={targetStudents.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 transition-colors"
            title="Cetak Halaman Sampul (Cover) dan Identitas Lengkap Siswa"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Cover &amp; Identitas
          </button>

          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={targetStudents.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0B2240] text-white hover:bg-[#13325b] disabled:opacity-40 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Rapor
          </button>

          <button
            type="button"
            onClick={handleOpenPrintTab}
            disabled={targetStudents.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Tab Cetak
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={targetStudents.length === 0 || isGeneratingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-40 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {isGeneratingPdf ? 'Membuat PDF...' : 'Unduh PDF'}
          </button>
        </div>
      </div>

      {/* Dokumen Pratinjau Rapor */}
      {targetStudents.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          <FileText className="w-8 h-8 mx-auto mb-2 text-slate-400" />
          Belum ada data peserta didik pada kelas ini.
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {targetStudents.map((st, idx) => (
            <RaporDocument
              key={st.id}
              student={st}
              schoolClass={selectedClass}
              waliKelas={waliKelas}
              subjects={subjects}
              grades={grades}
              attendance={attendance}
              cocurriculars={cocurriculars}
              extracurriculars={extracurriculars}
              homeroomNotes={homeroomNotes}
              settings={settings}
              semester={activeSemester}
              isLast={idx === targetStudents.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
