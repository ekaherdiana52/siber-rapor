import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Save, Search } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { HomeroomNoteRecord } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

interface DraftNote {
  studentId: string;
  catatan: string;
  keputusanKenaikan: HomeroomNoteRecord['keputusanKenaikan'];
}

export function HomeroomNotesPage() {
  const {
    currentUser,
    classes,
    students,
    grades,
    attendance,
    homeroomNotes,
    activeSemester,
    activeAcademicYearId,
    upsertHomeroomNoteBatch,
    showToast,
  } = useRapor();

  const perms = getPermissions(currentUser?.role);
  const canEdit = perms.canEditHomeroomNotes;

  const availableClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser]);

  const [selectedKelasId, setSelectedKelasId] = useState<string>(availableClasses[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, DraftNote>>({});
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (
      availableClasses.length > 0 &&
      !availableClasses.some((c) => c.id === selectedKelasId)
    ) {
      setSelectedKelasId(availableClasses[0].id);
    }
  }, [availableClasses, selectedKelasId]);

  const selectedClass = availableClasses.find((c) => c.id === selectedKelasId);

  const classStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        s.kelasId === selectedKelasId &&
        s.status === 'Aktif' &&
        (!q || s.nama.toLowerCase().includes(q) || s.nis.includes(q))
    );
  }, [students, selectedKelasId, search]);

  useEffect(() => {
    const next: Record<string, DraftNote> = {};
    students
      .filter((s) => s.kelasId === selectedKelasId && s.status === 'Aktif')
      .forEach((st) => {
        const existing = homeroomNotes.find(
          (n) => n.studentId === st.id && n.semester === activeSemester
        );
        const defaultKeputusan: HomeroomNoteRecord['keputusanKenaikan'] =
          activeSemester === 'Ganjil'
            ? 'Dalam Proses'
            : selectedClass?.tingkat === 'XII'
            ? 'Lulus'
            : 'Naik ke Tingkat Berikutnya';
        next[st.id] = {
          studentId: st.id,
          catatan: existing?.catatan ?? '',
          keputusanKenaikan: existing?.keputusanKenaikan ?? defaultKeputusan,
        };
      });
    setDrafts(next);
    setHasUnsaved(false);
  }, [selectedKelasId, activeSemester, students, homeroomNotes, selectedClass?.tingkat]);

  const getStudentStats = (studentId: string) => {
    const stGrades = grades.filter(
      (g) => g.studentId === studentId && g.semester === activeSemester && g.nilaiAkhir !== null
    );
    const avg =
      stGrades.length > 0
        ? (stGrades.reduce((a, b) => a + (b.nilaiAkhir ?? 0), 0) / stGrades.length).toFixed(1)
        : '-';
    const att = attendance.find((a) => a.studentId === studentId && a.semester === activeSemester);
    const totalAbsen = (att?.sakit ?? 0) + (att?.izin ?? 0) + (att?.alpha ?? 0);
    return { avg, totalAbsen, alpha: att?.alpha ?? 0 };
  };

  const generateSuggestedNotes = () => {
    if (!canEdit) return;
    setDrafts((prev) => {
      const next = { ...prev };
      classStudents.forEach((st) => {
        const stat = getStudentStats(st.id);
        const avgNum = stat.avg === '-' ? 82 : Number(stat.avg);
        let msg = '';
        if (avgNum >= 88 && stat.alpha === 0) {
          msg =
            'Prestasi akademik dan kedisiplinan sangat membanggakan. Pertahankan semangat belajar mendalam serta kemampuan kolaborasi pada semester mendatang.';
        } else if (avgNum >= 80) {
          msg =
            'Perkembangan akademik dan keterampilan kejuruan Bisnis Daring dan Pemasaran berjalan baik. Terus tingkatkan konsistensi dan inisiatif dalam diskusi kelas.';
        } else {
          msg =
            'Menunjukkan potensi yang dapat terus dikembangkan. Tingkatkan fokus belajar, ketepatan waktu tugas, dan kehadiran agar hasil belajar semakin optimal.';
        }
        next[st.id] = {
          ...(next[st.id] ?? {
            studentId: st.id,
            catatan: '',
            keputusanKenaikan: 'Dalam Proses',
          }),
          catatan: msg,
        };
      });
      return next;
    });
    setHasUnsaved(true);
    showToast('Saran catatan wali kelas berhasil diterapkan.');
  };

  const handleSaveAll = async () => {
    if (!canEdit) return;
    const records = Object.values(drafts).map((d) => ({
      studentId: d.studentId,
      academicYearId: activeAcademicYearId,
      semester: activeSemester,
      catatan: d.catatan,
      keputusanKenaikan: d.keputusanKenaikan,
    }));
    if (records.length === 0) return;

    setIsSaving(true);
    const ok = await upsertHomeroomNoteBatch(records);
    setIsSaving(false);
    if (ok) {
      setHasUnsaved(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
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

          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari siswa..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={generateSuggestedNotes}
              disabled={classStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2240] bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-sky-700" />
              <span>Buat Saran Catatan</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving || classStudents.length === 0}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                hasUnsaved ? 'bg-sky-600 hover:bg-sky-700' : 'bg-[#0B2240] hover:bg-[#13345E]'
              }`}
            >
              {hasUnsaved ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
              <span>
                {isSaving
                  ? 'Menyimpan...'
                  : hasUnsaved
                  ? 'Simpan Perubahan Catatan'
                  : 'Simpan Catatan'}
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4 min-w-[200px]">Siswa</th>
                <th className="py-3 px-4 w-36">Ringkasan</th>
                <th className="py-3 px-4 min-w-[320px]">Catatan Wali Kelas</th>
                <th className="py-3 px-4 w-56">Keputusan Semester</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Tidak ada siswa aktif pada kelas terpilih.
                  </td>
                </tr>
              ) : (
                classStudents.map((st, idx) => {
                  const stat = getStudentStats(st.id);
                  const row = drafts[st.id] ?? {
                    studentId: st.id,
                    catatan: '',
                    keputusanKenaikan: 'Dalam Proses' as const,
                  };
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{st.nama}</p>
                        <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                          NIS: {st.nis}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <p>
                          Rata-rata: <strong className="font-mono text-[#0B2240]">{stat.avg}</strong>
                        </p>
                        <p className="mt-0.5">
                          Absen: <strong className="font-mono">{stat.totalAbsen}</strong> hr
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <textarea
                          rows={3}
                          disabled={!canEdit}
                          value={row.catatan}
                          onChange={(e) => {
                            setDrafts((prev) => ({
                              ...prev,
                              [st.id]: { ...row, catatan: e.target.value },
                            }));
                            setHasUnsaved(true);
                          }}
                          placeholder="Tuliskan catatan motivasi dan perkembangan siswa..."
                          className="w-full py-2 px-3 text-xs text-slate-700 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 leading-relaxed disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          disabled={!canEdit}
                          value={row.keputusanKenaikan}
                          onChange={(e) => {
                            setDrafts((prev) => ({
                              ...prev,
                              [st.id]: {
                                ...row,
                                keputusanKenaikan: e.target
                                  .value as HomeroomNoteRecord['keputusanKenaikan'],
                              },
                            }));
                            setHasUnsaved(true);
                          }}
                          className="w-full px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                        >
                          <option value="Dalam Proses">Dalam Proses (Semester Berjalan)</option>
                          <option value="Naik ke Tingkat Berikutnya">
                            Naik ke Tingkat Berikutnya
                          </option>
                          <option value="Lulus">Lulus</option>
                          <option value="Tetap di Tingkat">Tetap di Tingkat</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
