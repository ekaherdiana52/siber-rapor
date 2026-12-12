import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  Maximize2,
  Minimize2,
  Printer,
  Users,
} from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { SchoolClass, Student, Subject } from '../types/rapor';
import {
  formatTanggalIndonesia,
  generateAndDownloadRaporPdf,
  openPrintBlobTab,
  RaporPrintPayload,
} from '../utils/raporPrint';
import { SchoolLogo } from './SchoolLogo';

interface RaporDocumentProps {
  student: Student;
  schoolClass?: SchoolClass;
  hasPageBreakAfter: boolean;
}

function RaporDocument({ student, schoolClass, hasPageBreakAfter }: RaporDocumentProps) {
  const {
    teachers,
    subjects,
    grades,
    attendance,
    cocurriculars,
    extracurriculars,
    homeroomNotes,
    settings,
    activeSemester,
  } = useRapor();

  const waliKelas = teachers.find((t) => t.id === schoolClass?.waliKelasId);

  const applicableSubjects = useMemo(() => {
    if (!schoolClass) return [];
    return subjects.filter((m) => m.tingkat.includes(schoolClass.tingkat));
  }, [subjects, schoolClass]);

  const umumSubjects = applicableSubjects.filter((s) => s.kelompok === 'Umum');
  const kejuruanSubjects = applicableSubjects.filter((s) => s.kelompok === 'Kejuruan');
  const mulokSubjects = applicableSubjects.filter(
    (s) => s.kelompok !== 'Umum' && s.kelompok !== 'Kejuruan'
  );

  const studentAtt = attendance.find(
    (a) => a.studentId === student.id && a.semester === activeSemester
  );
  const studentCoc = cocurriculars.find(
    (c) => c.studentId === student.id && c.semester === activeSemester
  );
  const studentExts = extracurriculars.filter(
    (e) => e.studentId === student.id && e.semester === activeSemester
  );
  const studentNote = homeroomNotes.find(
    (n) => n.studentId === student.id && n.semester === activeSemester
  );

  const getGradeFor = (subjectId: string) =>
    grades.find(
      (g) =>
        g.studentId === student.id &&
        g.subjectId === subjectId &&
        g.semester === activeSemester
    );

  const renderSubjectRows = (list: Subject[], startNum: number) =>
    list.map((sub, i) => {
      const gr = getGradeFor(sub.id);
      return (
        <tr key={sub.id} className="align-top">
          <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] tabular-nums">
            {startNum + i}
          </td>
          <td className="border border-slate-300 py-1.5 px-2.5 text-[11px] font-medium text-slate-900">
            {sub.nama}
          </td>
          {settings.tampilkanKKTP && (
            <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] tabular-nums text-slate-700">
              {sub.kktp}
            </td>
          )}
          <td className="border border-slate-300 py-1.5 px-2 text-center font-mono text-[11px] font-bold text-[#0B2240] tabular-nums">
            {gr?.nilaiAkhir !== null && gr?.nilaiAkhir !== undefined ? gr.nilaiAkhir : '-'}
          </td>
          <td className="border border-slate-300 py-1.5 px-2.5 text-[10.5px] text-slate-700 leading-snug">
            {gr?.deskripsi || 'Capaian kompetensi belum diinput pada semester ini.'}
          </td>
        </tr>
      );
    });

  return (
    <article
      className={`print-only-container rapor-sheet-screen bg-white border border-slate-300 rounded-xl shadow-xs mx-auto p-6 sm:p-9 text-slate-900 ${
        hasPageBreakAfter ? 'print-page-break' : ''
      }`}
    >
      {/* Official School Header */}
      <header className="border-b-2 border-[#0B2240] pb-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <SchoolLogo className="w-14 h-14 shrink-0" variant="color" />
          <div>
            <p className="text-[10.5px] font-semibold tracking-wide text-sky-800">
              LAPORAN HASIL BELAJAR PESERTA DIDIK ({settings.jenjang})
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#0B2240] tracking-tight leading-tight">
              {settings.namaSekolah}
            </h2>
            <p className="text-[11px] text-slate-600 mt-0.5">{settings.alamatSekolah}</p>
            <p className="text-[10.5px] text-slate-500 mt-0.5">
              NPSN: <span className="font-mono">{settings.npsn}</span> · {settings.kurikulum}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[11px] font-semibold text-[#0B2240]">
            Tahun Pelajaran {settings.tahunPelajaran}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">Semester {activeSemester}</p>
        </div>
      </header>

      {/* Student Identity Grid */}
      <section className="mt-4 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1 text-[11px] bg-slate-50/70 border border-slate-300 rounded-md p-3 print-break-inside-avoid">
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Nama Peserta Didik</span>
          <span>:</span>
          <span className="font-bold text-[#0B2240]">{student.nama}</span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Kelas / Rombel</span>
          <span>:</span>
          <span className="font-semibold">{schoolClass?.namaKelas ?? '-'}</span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">NIS / NISN</span>
          <span>:</span>
          <span className="font-mono tabular-nums">
            {student.nis} / {student.nisn}
          </span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Program Keahlian</span>
          <span>:</span>
          <span className="font-medium">
            {schoolClass?.programKeahlian ?? settings.programKeahlian}
          </span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Tempat, Tgl Lahir</span>
          <span>:</span>
          <span>
            {student.tempatLahir}, {formatTanggalIndonesia(student.tanggalLahir)}
          </span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Semester / Tahun</span>
          <span>:</span>
          <span>
            {activeSemester} / {settings.tahunPelajaran}
          </span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Nama Orang Tua/Wali</span>
          <span>:</span>
          <span>{student.namaOrtu}</span>
        </div>
        <div className="grid grid-cols-[122px_10px_1fr]">
          <span className="text-slate-600">Fase Kurikulum</span>
          <span>:</span>
          <span>{schoolClass?.tingkat === 'X' ? 'Fase E' : 'Fase F'}</span>
        </div>
      </section>

      {/* A. Nilai Akademik */}
      <section className="mt-4">
        <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
          A. Nilai dan Capaian Kompetensi Mata Pelajaran
        </h3>
        <table className="rapor-table w-full border-collapse border border-slate-300">
          <thead>
            <tr className="bg-[#0B2240] text-white text-[11px]">
              <th className="border border-slate-300 py-1.5 px-2 w-9 text-center">No</th>
              <th className="border border-slate-300 py-1.5 px-2.5 text-left w-48">
                Mata Pelajaran
              </th>
              {settings.tampilkanKKTP && (
                <th className="border border-slate-300 py-1.5 px-2 w-14 text-center">KKTP</th>
              )}
              <th className="border border-slate-300 py-1.5 px-2 w-16 text-center">Nilai Akhir</th>
              <th className="border border-slate-300 py-1.5 px-2.5 text-left">
                Capaian Kompetensi (Pembelajaran Mendalam)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={settings.tampilkanKKTP ? 5 : 4}
                className="border border-slate-300 bg-slate-100 py-1 px-2.5 text-[11px] font-bold text-[#0B2240]"
              >
                Kelompok Mata Pelajaran Umum
              </td>
            </tr>
            {renderSubjectRows(umumSubjects, 1)}
            <tr>
              <td
                colSpan={settings.tampilkanKKTP ? 5 : 4}
                className="border border-slate-300 bg-slate-100 py-1 px-2.5 text-[11px] font-bold text-[#0B2240]"
              >
                Kelompok Mata Pelajaran Kejuruan ({settings.programKeahlian})
              </td>
            </tr>
            {renderSubjectRows(kejuruanSubjects, umumSubjects.length + 1)}
            {mulokSubjects.length > 0 && (
              <>
                <tr>
                  <td
                    colSpan={settings.tampilkanKKTP ? 5 : 4}
                    className="border border-slate-300 bg-slate-100 py-1 px-2.5 text-[11px] font-bold text-[#0B2240]"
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
          <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
            B. Kokurikuler (Projek Pembelajaran Mendalam)
          </h3>
          <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-[#0B2240]">
                <th className="border border-slate-300 py-1.5 px-2.5 text-left w-52">
                  Tema & Dimensi Projek
                </th>
                <th className="border border-slate-300 py-1.5 px-2.5 text-center w-36">Predikat</th>
                <th className="border border-slate-300 py-1.5 px-2.5 text-left">
                  Deskripsi Capaian Projek
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="align-top">
                <td className="border border-slate-300 py-2 px-2.5">
                  <p className="font-semibold text-slate-900">
                    {studentCoc?.temaProjek ??
                      'Kewirausahaan Digital: Membangun Toko Daring Berkelanjutan'}
                  </p>
                  <p className="text-[10.5px] text-slate-600 mt-0.5">
                    {studentCoc?.dimensi ?? 'Kreativitas, Kolaborasi, dan Bernalar Kritis'}
                  </p>
                </td>
                <td className="border border-slate-300 py-2 px-2.5 text-center font-semibold text-[#0B2240]">
                  {studentCoc?.predikat ?? 'Belum Dinilai'}
                </td>
                <td className="border border-slate-300 py-2 px-2.5 text-[10.5px] text-slate-700 leading-snug">
                  {studentCoc?.catatan ?? 'Penilaian kokurikuler belum diisi pada semester ini.'}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* C. Ekstrakurikuler & D. Ketidakhadiran */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-4 print-break-inside-avoid">
        {settings.tampilkanEkstrakurikuler && (
          <section className="md:col-span-7 print:col-span-7">
            <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">C. Ekstrakurikuler</h3>
            <table className="rapor-table w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-[#0B2240]">
                  <th className="border border-slate-300 py-1.5 px-2 w-8 text-center">No</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-left">Kegiatan</th>
                  <th className="border border-slate-300 py-1.5 px-2 w-24 text-center">Predikat</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-left">Keterangan</th>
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
                      <td className="border border-slate-300 py-1.5 px-2 font-medium">
                        {ek.namaKegiatan}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-center font-semibold">
                        {ek.predikat}
                      </td>
                      <td className="border border-slate-300 py-1.5 px-2 text-[10.5px] text-slate-700">
                        {ek.keterangan}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        )}

        <section
          className={
            settings.tampilkanEkstrakurikuler
              ? 'md:col-span-5 print:col-span-5'
              : 'md:col-span-12 print:col-span-12'
          }
        >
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

      {/* Catatan Wali Kelas & Keputusan */}
      <section className="mt-4 print-break-inside-avoid">
        <h3 className="text-xs font-bold text-[#0B2240] mb-1.5">
          {settings.tampilkanEkstrakurikuler ? 'E.' : 'D.'} Catatan Wali Kelas
        </h3>
        <div className="border border-slate-300 rounded-md p-3 text-[11px] text-slate-800 leading-relaxed min-h-[54px]">
          <p>
            {studentNote?.catatan ||
              'Terus tingkatkan semangat belajar, kedisiplinan, dan penguasaan kompetensi Bisnis Daring dan Pemasaran.'}
          </p>
          {studentNote && studentNote.keputusanKenaikan !== 'Dalam Proses' && (
            <p className="mt-1.5 pt-1.5 border-t border-slate-200 font-semibold text-[#0B2240]">
              Keputusan Semester: {studentNote.keputusanKenaikan}
            </p>
          )}
        </div>
      </section>

      {/* Signature Block */}
      <footer className="mt-7 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-6 text-[11px] text-slate-800 print-break-inside-avoid">
        <div className="text-center sm:text-left print:text-left">
          <p>Mengetahui,</p>
          <p className="font-semibold">Orang Tua / Wali</p>
          <div className="h-14" />
          <p className="font-semibold underline underline-offset-4">{student.namaOrtu}</p>
        </div>

        <div className="text-center">
          <p>Mengetahui,</p>
          <p className="font-semibold">Kepala {settings.namaSekolah}</p>
          <div className="h-14" />
          <p className="font-bold text-[#0B2240] underline underline-offset-4">
            {settings.namaKepalaSekolah}
          </p>
          <p className="font-mono text-[10px] text-slate-600 mt-0.5">
            NIP. {settings.nipKepalaSekolah}
          </p>
        </div>

        <div className="text-center sm:text-right print:text-right">
          <p>
            {settings.kota}, {formatTanggalIndonesia(settings.tanggalRapor)}
          </p>
          <p className="font-semibold">Wali Kelas {schoolClass?.namaKelas}</p>
          <div className="h-14" />
          <p className="font-bold text-[#0B2240] underline underline-offset-4">
            {waliKelas?.nama ?? 'Wali Kelas'}
          </p>
          <p className="font-mono text-[10px] text-slate-600 mt-0.5">
            NIP. {waliKelas?.nip ?? '-'}
          </p>
        </div>
      </footer>

      <p className="mt-5 pt-2.5 border-t border-slate-200 text-[9.5px] text-slate-500 text-center">
        {settings.catatanResmiSekolah}
      </p>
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
    logActivity,
    showToast,
  } = useRapor();

  const availableClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser]);

  const [selectedKelasId, setSelectedKelasId] = useState<string>(availableClasses[0]?.id ?? '');

  useEffect(() => {
    if (
      availableClasses.length > 0 &&
      !availableClasses.some((c) => c.id === selectedKelasId)
    ) {
      setSelectedKelasId(availableClasses[0].id);
    }
  }, [availableClasses, selectedKelasId]);

  const classStudents = useMemo(
    () => students.filter((s) => s.kelasId === selectedKelasId && s.status === 'Aktif'),
    [students, selectedKelasId]
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string>(classStudents[0]?.id ?? '');
  const [printScope, setPrintScope] = useState<'single' | 'class'>('single');
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [printNotice, setPrintNotice] = useState<{
    type: 'warning' | 'error';
    message: string;
    blobUrl?: string;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    if (classStudents.length > 0 && !classStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(classStudents[0].id);
    }
  }, [classStudents, selectedStudentId]);

  const activeClass = availableClasses.find((c) => c.id === selectedKelasId);
  const activeStudent = students.find((s) => s.id === selectedStudentId) ?? classStudents[0];
  const currentIndex = classStudents.findIndex((s) => s.id === activeStudent?.id);

  const studentsToRender = useMemo(() => {
    if (printScope === 'class') return classStudents;
    return activeStudent ? [activeStudent] : [];
  }, [printScope, classStudents, activeStudent]);

  const buildPayload = (): RaporPrintPayload => ({
    students: studentsToRender,
    schoolClass: activeClass,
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

  const handlePrevStudent = () => {
    if (currentIndex > 0) {
      setSelectedStudentId(classStudents[currentIndex - 1].id);
    }
  };

  const handleNextStudent = () => {
    if (currentIndex >= 0 && currentIndex < classStudents.length - 1) {
      setSelectedStudentId(classStudents[currentIndex + 1].id);
    }
  };

  const handleDownloadPdf = () => {
    if (studentsToRender.length === 0) {
      setPrintNotice({
        type: 'error',
        message: 'Tidak ada data siswa yang dapat diekspor ke PDF.',
      });
      return;
    }
    try {
      setIsExportingPdf(true);
      const filename = generateAndDownloadRaporPdf(buildPayload());
      setPrintNotice(null);
      showToast(`File PDF berhasil diunduh: ${filename}`);
      logActivity('Rapor', `Mengunduh PDF rapor (${filename})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat PDF.';
      setPrintNotice({
        type: 'error',
        message: `Gagal membuat file PDF rapor: ${msg}`,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenBlobTab = () => {
    if (studentsToRender.length === 0) {
      setPrintNotice({
        type: 'error',
        message: 'Tidak ada data rapor siswa untuk dibuka di tab baru.',
      });
      return;
    }
    try {
      const { opened, blobUrl } = openPrintBlobTab(buildPayload());
      if (opened) {
        setPrintNotice(null);
        showToast('Dokumen rapor dibuka di tab baru dan siap dicetak.');
        logActivity('Rapor', 'Membuka dokumen cetak rapor di tab baru');
      } else {
        setPrintNotice({
          type: 'warning',
          message:
            'Pembukaan tab baru diblokir oleh pengaturan sandbox/popup browser. Gunakan tombol "Unduh PDF" untuk menyimpan dan mencetak dokumen rapor.',
          blobUrl,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyiapkan dokumen cetak.';
      setPrintNotice({ type: 'error', message: msg });
    }
  };

  const handlePrint = () => {
    setPrintNotice(null);

    const printContainer = document.getElementById('rapor-print-area');
    if (!printContainer || studentsToRender.length === 0) {
      setPrintNotice({
        type: 'error',
        message: 'Elemen rapor tidak ditemukan atau tidak ada data siswa aktif.',
      });
      return;
    }

    const logDesc =
      printScope === 'class'
        ? `Mencetak rapor seluruh kelas ${activeClass?.namaKelas ?? ''} (${studentsToRender.length} siswa) Semester ${activeSemester}`
        : `Mencetak rapor ${activeStudent?.nama ?? ''} (${activeClass?.namaKelas ?? ''}) Semester ${activeSemester}`;

    // Detect if Chrome sandboxed iframe blocks window.print()
    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    let printThrew = false;
    const startTime = performance.now();
    try {
      window.focus();
      window.print();
    } catch {
      printThrew = true;
    }
    const elapsed = performance.now() - startTime;
    window.removeEventListener('beforeprint', onBeforePrint);

    if (!printThrew && (beforePrintFired || elapsed > 120)) {
      window.setTimeout(() => {
        logActivity('Rapor', logDesc);
      }, 100);
      return;
    }

    // Fallback when window.print() is silently ignored by preview iframe sandbox
    try {
      const { opened, blobUrl } = openPrintBlobTab(buildPayload());
      if (opened) {
        showToast('Dialog cetak dibuka melalui tab dokumen A4 terpisah.');
        logActivity('Rapor', logDesc);
      } else {
        setPrintNotice({
          type: 'warning',
          message:
            'Browser preview iframe membatasi dialog cetak langsung (window.print & popup). Klik "Unduh PDF" untuk menghasilkan file PDF A4 rapor sekarang.',
          blobUrl,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Proses pencetakan dibatasi oleh browser.';
      setPrintNotice({
        type: 'error',
        message: `${msg} Silakan gunakan tombol "Unduh PDF".`,
      });
    }
  };

  const handleToggleFullscreen = () => {
    setFullscreenMode((prev) => {
      const next = !prev;
      if (next && activeStudent) {
        showToast(
          printScope === 'class'
            ? `Pratinjau layar penuh kelas ${activeClass?.namaKelas} (${classStudents.length} rapor)`
            : `Menampilkan pratinjau layar penuh untuk ${activeStudent.nama}`
        );
      }
      return next;
    });
  };

  return (
    <div
      className={
        fullscreenMode
          ? 'print-fullscreen-wrapper fixed inset-0 z-50 bg-slate-200 overflow-y-auto p-4 sm:p-8'
          : 'space-y-5'
      }
    >
      {/* Non-Printable Control Toolbar */}
      <div className="no-print print:hidden bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5 rapor-sheet-screen mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 flex-wrap">
            <select
              value={selectedKelasId}
              onChange={(e) => setSelectedKelasId(e.target.value)}
              aria-label="Pilih kelas"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium text-slate-800 focus:outline-none focus:border-sky-600"
            >
              {availableClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>

            {printScope === 'single' && (
              <>
                <select
                  value={activeStudent?.id ?? ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  aria-label="Pilih siswa"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium text-slate-800 focus:outline-none focus:border-sky-600 flex-1 min-w-[200px] max-w-xs"
                >
                  {classStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nama} ({st.nis})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevStudent}
                    disabled={currentIndex <= 0}
                    className="p-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    title="Siswa sebelumnya"
                    aria-label="Siswa sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStudent}
                    disabled={currentIndex < 0 || currentIndex >= classStudents.length - 1}
                    className="p-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    title="Siswa berikutnya"
                    aria-label="Siswa berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {/* Print Scope Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setPrintScope('single')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  printScope === 'single'
                    ? 'bg-white text-[#0B2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Siswa Terpilih
              </button>
              <button
                type="button"
                onClick={() => setPrintScope('class')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  printScope === 'class'
                    ? 'bg-white text-[#0B2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Satu Kelas ({classStudents.length})</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B2240] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {fullscreenMode ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{fullscreenMode ? 'Tutup Layar Penuh' : 'Layar Penuh'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenBlobTab}
              disabled={studentsToRender.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B2240] bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Tab Cetak</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={studentsToRender.length === 0 || isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={studentsToRender.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rapor</span>
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
          Format Cetak: <strong className="text-slate-700">A4 Potret</strong> · Semester{' '}
          <strong className="text-slate-700">{activeSemester}</strong> · Jika dialog cetak browser diblokir oleh mode preview iframe, gunakan <strong className="text-slate-700">Unduh PDF</strong> untuk menyimpan rapor A4 siap cetak secara langsung.
        </p>

        {/* Clear Print Error / Sandbox Fallback Banner */}
        {printNotice && (
          <div
            role="alert"
            className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
              printNotice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{printNotice.message}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {printNotice.blobUrl && (
                <a
                  href={printNotice.blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 text-amber-900 font-semibold rounded-md hover:bg-amber-100 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Dokumen</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B2240] text-white font-semibold rounded-md hover:bg-[#13345E] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh PDF Sekarang</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Printable A4 Rapor Document(s) */}
      {studentsToRender.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500 rapor-sheet-screen mx-auto">
          <Eye className="w-8 h-8 mx-auto text-slate-300 mb-2" />
          <p className="text-sm">Tidak ada siswa aktif di kelas ini untuk dipratinjau.</p>
        </div>
      ) : (
        <div id="rapor-print-area" className="space-y-8 print:space-y-0">
          {studentsToRender.map((student, idx) => (
            <React.Fragment key={student.id}>
              {printScope === 'class' && idx > 0 && (
                <div className="no-print print:hidden rapor-sheet-screen mx-auto flex items-center gap-3 text-xs text-slate-400">
                  <div className="flex-1 h-px bg-slate-300" />
                  <span>
                    Pemisah Halaman Cetak (Rapor {idx + 1} dari {studentsToRender.length})
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
              )}
              <RaporDocument
                student={student}
                schoolClass={activeClass}
                hasPageBreakAfter={idx < studentsToRender.length - 1}
              />
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
