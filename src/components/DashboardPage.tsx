import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Printer,
  Users,
} from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { canAccessPage, getPermissions } from '../utils/raporHelpers';

export function DashboardPage() {
  const {
    currentUser,
    students,
    teachers,
    classes,
    subjects,
    grades,
    attendance,
    activityLogs,
    activeSemester,
    settings,
    setActivePage,
  } = useRapor();

  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const permissions = getPermissions(currentUser?.role);

  const stats = useMemo(() => {
    let totalExpectedGrades = 0;
    let totalFilledGrades = 0;
    let totalScoreSum = 0;
    let passingCount = 0;

    const perClassStats = classes.map((cls) => {
      const clsStudents = students.filter((s) => s.kelasId === cls.id && s.status === 'Aktif');
      const clsSubjects = subjects.filter((m) => m.tingkat.includes(cls.tingkat));
      const expected = clsStudents.length * clsSubjects.length;
      let filled = 0;
      let scoreSum = 0;

      clsStudents.forEach((st) => {
        clsSubjects.forEach((sub) => {
          const g = grades.find(
            (gr) =>
              gr.studentId === st.id &&
              gr.subjectId === sub.id &&
              gr.semester === activeSemester &&
              gr.nilaiAkhir !== null
          );
          if (g && g.nilaiAkhir !== null) {
            filled += 1;
            scoreSum += g.nilaiAkhir;
            totalScoreSum += g.nilaiAkhir;
            if (g.nilaiAkhir >= sub.kktp) {
              passingCount += 1;
            }
          }
        });
      });

      totalExpectedGrades += expected;
      totalFilledGrades += filled;

      return {
        id: cls.id,
        namaKelas: cls.namaKelas,
        tingkat: cls.tingkat,
        jumlahSiswa: clsStudents.length,
        expected,
        filled,
        persen: expected > 0 ? Math.round((filled / expected) * 100) : 0,
        rataRata: filled > 0 ? Number((scoreSum / filled).toFixed(1)) : 0,
      };
    });

    const perSubjectStats = subjects.map((sub) => {
      const eligibleStudents = students.filter((st) => {
        const cls = classes.find((c) => c.id === st.kelasId);
        return cls && sub.tingkat.includes(cls.tingkat) && st.status === 'Aktif';
      });
      const expected = eligibleStudents.length;
      const filledRecords = grades.filter(
        (gr) =>
          gr.subjectId === sub.id &&
          gr.semester === activeSemester &&
          gr.nilaiAkhir !== null &&
          eligibleStudents.some((st) => st.id === gr.studentId)
      );
      const filled = filledRecords.length;
      const avg =
        filled > 0
          ? Number(
              (filledRecords.reduce((acc, cur) => acc + (cur.nilaiAkhir ?? 0), 0) / filled).toFixed(1)
            )
          : 0;

      return {
        id: sub.id,
        kode: sub.kode,
        nama: sub.nama,
        kelompok: sub.kelompok,
        expected,
        filled,
        persen: expected > 0 ? Math.round((filled / expected) * 100) : 0,
        rataRata: avg,
      };
    });

    const gradeCompletionPct =
      totalExpectedGrades > 0 ? Math.round((totalFilledGrades / totalExpectedGrades) * 100) : 0;
    const globalAvg =
      totalFilledGrades > 0 ? Number((totalScoreSum / totalFilledGrades).toFixed(1)) : 0;
    const passingPct =
      totalFilledGrades > 0 ? Math.round((passingCount / totalFilledGrades) * 100) : 0;

    const putra = students.filter((s) => s.jenisKelamin === 'L').length;
    const putri = students.filter((s) => s.jenisKelamin === 'P').length;
    const tingkatCounts = (['X', 'XI', 'XII'] as const).map((t) => ({
      tingkat: t,
      count: students.filter((s) => classes.find((c) => c.id === s.kelasId)?.tingkat === t).length,
    }));

    const attendanceCount = attendance.filter((a) => a.semester === activeSemester).length;

    return {
      totalExpectedGrades,
      totalFilledGrades,
      gradeCompletionPct,
      globalAvg,
      passingPct,
      perClassStats,
      perSubjectStats,
      putra,
      putri,
      tingkatCounts,
      attendanceCount,
    };
  }, [students, classes, subjects, grades, attendance, activeSemester]);

  const kpiCards = [
    {
      label: 'Jumlah Siswa',
      value: students.length,
      sub: `${stats.putra} Laki-laki · ${stats.putri} Perempuan`,
      icon: GraduationCap,
      target: 'siswa' as const,
    },
    {
      label: 'Jumlah Guru',
      value: teachers.length,
      sub: `${teachers.filter((t) => t.status === 'Tetap').length} Guru Tetap · ${
        teachers.filter((t) => t.status !== 'Tetap').length
      } Lainnya`,
      icon: Users,
      target: 'guru' as const,
    },
    {
      label: 'Rombongan Belajar',
      value: classes.length,
      sub: `${settings.programKeahlian}`,
      icon: Layers,
      target: 'kelas' as const,
    },
    {
      label: 'Mata Pelajaran',
      value: subjects.length,
      sub: `${subjects.filter((m) => m.kelompok === 'Kejuruan').length} Kejuruan · ${
        subjects.filter((m) => m.kelompok === 'Umum').length
      } Umum`,
      icon: BookOpen,
      target: 'mapel' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Institutional Banner Strip */}
      <div className="bg-[#0B2240] text-white rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-sky-300 font-medium">
            {settings.kurikulum} · Semester {activeSemester} ({settings.tahunPelajaran})
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
            Ringkasan Pengelolaan Rapor {settings.namaSekolah}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Masuk sebagai <strong className="text-white">{currentUser?.name}</strong> ({currentUser?.role}
            {currentUser?.kelasAmpuan ? ` · ${currentUser.kelasAmpuan}` : ''}). Data tersinkronisasi langsung dengan Supabase.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {permissions.canEditGrades && canAccessPage(currentUser?.role, 'nilai') && (
            <button
              type="button"
              onClick={() => setActivePage('nilai')}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Input Nilai Sekarang
            </button>
          )}
          {permissions.canPrintReport && canAccessPage(currentUser?.role, 'rapor') && (
            <button
              type="button"
              onClick={() => setActivePage('rapor')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Pratinjau & Cetak</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const allowed = canAccessPage(currentUser?.role, card.target);
          return (
            <button
              key={card.label}
              type="button"
              disabled={!allowed}
              onClick={() => allowed && setActivePage(card.target)}
              className={`bg-white border border-slate-200 rounded-xl p-5 text-left transition-colors group ${
                allowed ? 'hover:border-sky-500 cursor-pointer' : 'opacity-90 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <Icon className="w-4 h-4 text-sky-600 group-hover:text-[#0B2240] transition-colors" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-3xl font-bold text-[#0B2240] tabular-nums">{card.value}</p>
                {allowed && (
                  <span className="text-xs font-medium text-sky-700 inline-flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                    Buka
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Charts & Grading Progress Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#0B2240]">
                  Grafik Ringkasan Nilai & Kelengkapan per Kelas
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan rata-rata nilai akhir dan progres pengisian Semester {activeSemester}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0B2240]" />
                  Rata-rata Nilai
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-500" />
                  Kelengkapan (%)
                </span>
              </div>
            </div>

            <div className="mt-6">
              {stats.perClassStats.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Belum ada data kelas pada database.
                </div>
              ) : (
                <svg
                  viewBox="0 0 600 230"
                  className="w-full h-56 overflow-visible"
                  role="img"
                  aria-label="Grafik Ringkasan Nilai dan Kelengkapan per Kelas"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = 190 - (tick / 100) * 160;
                    return (
                      <g key={tick}>
                        <line
                          x1="42"
                          y1={y}
                          x2="580"
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={tick === 0 ? undefined : '3 3'}
                        />
                        <text x="34" y={y + 4} textAnchor="end" className="fill-slate-400 text-[11px] font-mono">
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {stats.perClassStats.map((cls, idx) => {
                    const groupWidth = 520 / Math.max(1, stats.perClassStats.length);
                    const centerX = 52 + idx * groupWidth + groupWidth / 2;
                    const avgHeight = (cls.rataRata / 100) * 160;
                    const pctHeight = (cls.persen / 100) * 160;
                    const isHovered = hoveredBar === cls.id;

                    return (
                      <g
                        key={cls.id}
                        onMouseEnter={() => setHoveredBar(cls.id)}
                        onMouseLeave={() => setHoveredBar(null)}
                        className="cursor-pointer"
                      >
                        {isHovered && (
                          <rect x={centerX - 48} y={20} width={96} height={170} rx={6} fill="#F1F5F9" />
                        )}
                        <rect
                          x={centerX - 30}
                          y={190 - avgHeight}
                          width={26}
                          height={Math.max(2, avgHeight)}
                          rx={4}
                          fill="#0B2240"
                        />
                        <text
                          x={centerX - 17}
                          y={184 - avgHeight}
                          textAnchor="middle"
                          className="fill-[#0B2240] text-[11px] font-semibold font-mono"
                        >
                          {cls.rataRata}
                        </text>

                        <rect
                          x={centerX + 4}
                          y={190 - pctHeight}
                          width={26}
                          height={Math.max(2, pctHeight)}
                          rx={4}
                          fill="#0EA5E9"
                        />
                        <text
                          x={centerX + 17}
                          y={184 - pctHeight}
                          textAnchor="middle"
                          className="fill-sky-700 text-[11px] font-semibold font-mono"
                        >
                          {cls.persen}%
                        </text>

                        <text x={centerX} y={212} textAnchor="middle" className="fill-slate-700 text-[12px] font-semibold">
                          {cls.namaKelas}
                        </text>
                        <text x={centerX} y={226} textAnchor="middle" className="fill-slate-400 text-[10px]">
                          {cls.jumlahSiswa} siswa
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Rata-rata Sekolah</p>
              <p className="text-lg font-bold text-[#0B2240] tabular-nums">{stats.globalAvg}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ketuntasan KKTP</p>
              <p className="text-lg font-bold text-emerald-700 tabular-nums">{stats.passingPct}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Sebaran Tingkat</p>
              <p className="text-xs font-semibold text-slate-700 mt-1 tabular-nums">
                {stats.tingkatCounts.map((t) => `${t.tingkat}: ${t.count}`).join(' · ')}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#0B2240]">Statistik Pengisian Nilai</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {stats.totalFilledGrades} dari {stats.totalExpectedGrades} entri nilai terisi
              </p>
            </div>
            <span className="text-xl font-bold text-sky-700 tabular-nums">{stats.gradeCompletionPct}%</span>
          </div>

          <div className="mt-4">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 rounded-full transition-all duration-300"
                style={{ width: `${stats.gradeCompletionPct}%` }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-3 flex-1 overflow-y-auto max-h-[260px] pr-1">
            {stats.perSubjectStats.map((sub) => (
              <div key={sub.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 truncate pr-3">{sub.nama}</span>
                  <span className="text-slate-500 font-mono tabular-nums shrink-0">
                    {sub.filled}/{sub.expected} ({sub.persen}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${sub.persen === 100 ? 'bg-emerald-600' : 'bg-[#0B2240]'}`}
                    style={{ width: `${sub.persen}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {canAccessPage(currentUser?.role, 'nilai') && (
            <button
              type="button"
              onClick={() => setActivePage('nilai')}
              className="mt-5 w-full py-2 px-4 border border-slate-200 hover:border-sky-600 hover:bg-sky-50 text-xs font-semibold text-[#0B2240] rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ClipboardCheck className="w-4 h-4 text-sky-600" />
              <span>Buka Halaman Input Nilai</span>
            </button>
          )}
        </div>
      </div>

      {/* Aktivitas Terbaru & Kesiapan Rapor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#0B2240]">Aktivitas Terbaru</h3>
              <p className="text-xs text-slate-500 mt-0.5">Riwayat pembaruan data pada database Supabase</p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">{activityLogs.length} catatan</span>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {activityLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Belum ada catatan aktivitas.</p>
            ) : (
              activityLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{log.deskripsi}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {log.kategori} · {log.aktor}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">{log.waktu}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0B2240]">Kesiapan Dokumen Rapor</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Status kelengkapan komponen rapor Semester {activeSemester}
            </p>

            <div className="mt-5 space-y-3.5 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Identitas Sekolah & Kepsek</span>
                <span className="font-semibold text-emerald-700 text-xs">Lengkap</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Nilai Mata Pelajaran</span>
                <span className="font-semibold text-[#0B2240] font-mono tabular-nums text-xs">
                  {stats.gradeCompletionPct}% terisi
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Rekap Absensi Siswa</span>
                <span className="font-semibold text-[#0B2240] font-mono tabular-nums text-xs">
                  {stats.attendanceCount}/{students.length} siswa
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-600">Tanggal Rapor</span>
                <span className="font-mono text-xs text-slate-700 tabular-nums">{settings.tanggalRapor}</span>
              </div>
            </div>
          </div>

          {permissions.canPrintReport && canAccessPage(currentUser?.role, 'rapor') && (
            <button
              type="button"
              onClick={() => setActivePage('rapor')}
              className="mt-6 w-full py-2.5 px-4 bg-[#0B2240] hover:bg-[#13345E] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Buka Pratinjau & Cetak Rapor</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
