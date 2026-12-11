import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Save, Search } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { buildAutoDeskripsi, getPermissions } from '../utils/raporHelpers';

interface DraftRow {
  studentId: string;
  formatif: string;
  sumatifLingkup: string;
  sumatifAkhir: string;
  deskripsi: string;
}

function calcNilaiAkhir(f: string, sl: string, sa: string): number | null {
  const nF = f === '' ? null : Number(f);
  const nSL = sl === '' ? null : Number(sl);
  const nSA = sa === '' ? null : Number(sa);
  if (nF === null && nSL === null && nSA === null) return null;
  const vF = nF ?? 0;
  const vSL = nSL ?? vF;
  const vSA = nSA ?? vF;
  return Math.round(vF * 0.4 + vSL * 0.3 + vSA * 0.3);
}

function getPredikat(score: number | null, kktp: number): { label: string; colorClass: string } {
  if (score === null) return { label: 'Belum Diisi', colorClass: 'text-slate-400' };
  if (score >= 90) return { label: 'Sangat Baik', colorClass: 'text-emerald-700' };
  if (score >= 80) return { label: 'Baik', colorClass: 'text-sky-700' };
  if (score >= kktp) return { label: 'Cukup', colorClass: 'text-amber-700' };
  return { label: 'Perlu Bimbingan', colorClass: 'text-red-700' };
}

export function GradesPage() {
  const {
    currentUser,
    classes,
    students,
    subjects,
    teachingAssignments,
    grades,
    activeSemester,
    activeAcademicYearId,
    bulkUpsertGrades,
    showToast,
  } = useRapor();

  const canEdit = getPermissions(currentUser?.role).canEditGrades;

  // Determine allowed classes based on role
  const allowedClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    if (currentUser?.role === 'Guru Mata Pelajaran' && currentUser.teacherId) {
      const assignedClassIds = new Set(
        teachingAssignments
          .filter((a) => a.teacherId === currentUser.teacherId && a.semester === activeSemester)
          .map((a) => a.classId)
      );
      if (assignedClassIds.size > 0) {
        return classes.filter((c) => assignedClassIds.has(c.id));
      }
    }
    return classes;
  }, [classes, currentUser, teachingAssignments, activeSemester]);

  const [selectedKelasId, setSelectedKelasId] = useState<string>(allowedClasses[0]?.id ?? '');

  useEffect(() => {
    if (allowedClasses.length > 0 && !allowedClasses.some((c) => c.id === selectedKelasId)) {
      setSelectedKelasId(allowedClasses[0].id);
    }
  }, [allowedClasses, selectedKelasId]);

  const selectedClass = allowedClasses.find((c) => c.id === selectedKelasId) ?? allowedClasses[0];

  const availableSubjects = useMemo(() => {
    if (!selectedClass) return subjects;
    const byTingkat = subjects.filter((s) => s.tingkat.includes(selectedClass.tingkat));
    if (currentUser?.role === 'Guru Mata Pelajaran' && currentUser.teacherId) {
      const assignedSubIds = new Set(
        teachingAssignments
          .filter(
            (a) =>
              a.teacherId === currentUser.teacherId &&
              a.classId === selectedClass.id &&
              a.semester === activeSemester
          )
          .map((a) => a.subjectId)
      );
      if (assignedSubIds.size > 0) {
        return byTingkat.filter((s) => assignedSubIds.has(s.id));
      }
      return byTingkat.filter((s) => s.guruId === currentUser.teacherId);
    }
    return byTingkat;
  }, [subjects, selectedClass, currentUser, teachingAssignments, activeSemester]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(availableSubjects[0]?.id ?? '');
  const [searchStudent, setSearchStudent] = useState('');
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(availableSubjects[0].id);
    }
  }, [availableSubjects, selectedSubjectId]);

  const activeSubject = availableSubjects.find((s) => s.id === selectedSubjectId) ?? availableSubjects[0];

  const classStudents = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    return students.filter(
      (st) =>
        st.kelasId === selectedKelasId &&
        st.status === 'Aktif' &&
        (!q || st.nama.toLowerCase().includes(q) || st.nis.includes(q))
    );
  }, [students, selectedKelasId, searchStudent]);

  useEffect(() => {
    if (!activeSubject) return;
    const nextDrafts: Record<string, DraftRow> = {};
    students
      .filter((st) => st.kelasId === selectedKelasId && st.status === 'Aktif')
      .forEach((st) => {
        const rec = grades.find(
          (g) =>
            g.studentId === st.id &&
            g.subjectId === activeSubject.id &&
            g.semester === activeSemester
        );
        nextDrafts[st.id] = {
          studentId: st.id,
          formatif: rec?.formatif !== null && rec?.formatif !== undefined ? String(rec.formatif) : '',
          sumatifLingkup:
            rec?.sumatifLingkup !== null && rec?.sumatifLingkup !== undefined
              ? String(rec.sumatifLingkup)
              : '',
          sumatifAkhir:
            rec?.sumatifAkhir !== null && rec?.sumatifAkhir !== undefined
              ? String(rec.sumatifAkhir)
              : '',
          deskripsi: rec?.deskripsi ?? '',
        };
      });
    setDrafts(nextDrafts);
    setHasUnsaved(false);
  }, [selectedKelasId, activeSubject?.id, activeSemester, students, grades]);

  const updateField = (studentId: string, field: keyof Omit<DraftRow, 'studentId'>, rawVal: string) => {
    let val = rawVal;
    if (field !== 'deskripsi' && rawVal !== '') {
      const num = Number(rawVal);
      if (Number.isNaN(num)) return;
      val = String(Math.max(0, Math.min(100, Math.round(num))));
    }
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? {
          studentId,
          formatif: '',
          sumatifLingkup: '',
          sumatifAkhir: '',
          deskripsi: '',
        }),
        [field]: val,
      },
    }));
    setHasUnsaved(true);
  };

  const handleGenerateDescriptions = () => {
    if (!activeSubject) return;
    setDrafts((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((stId) => {
        const row = next[stId];
        const na = calcNilaiAkhir(row.formatif, row.sumatifLingkup, row.sumatifAkhir);
        if (na !== null) {
          next[stId] = {
            ...row,
            deskripsi: buildAutoDeskripsi(activeSubject.nama, na, activeSubject.capaianPembelajaran),
          };
        }
      });
      return next;
    });
    setHasUnsaved(true);
    showToast('Deskripsi capaian Pembelajaran Mendalam diterapkan.');
  };

  const handleSaveAll = async () => {
    if (!activeSubject || !canEdit) return;
    const payload = Object.values(drafts).map((row) => {
      const f = row.formatif === '' ? null : Number(row.formatif);
      const sl = row.sumatifLingkup === '' ? null : Number(row.sumatifLingkup);
      const sa = row.sumatifAkhir === '' ? null : Number(row.sumatifAkhir);
      const na = calcNilaiAkhir(row.formatif, row.sumatifLingkup, row.sumatifAkhir);
      return {
        studentId: row.studentId,
        subjectId: activeSubject.id,
        academicYearId: activeAcademicYearId,
        semester: activeSemester,
        formatif: f,
        sumatifLingkup: sl,
        sumatifAkhir: sa,
        nilaiAkhir: na,
        deskripsi: row.deskripsi,
      };
    });
    setSaving(true);
    const ok = await bulkUpsertGrades(payload);
    setSaving(false);
    if (ok) setHasUnsaved(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas / Rombel</label>
            <select
              value={selectedKelasId}
              onChange={(e) => setSelectedKelasId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600 font-medium"
            >
              {allowedClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
            <select
              value={activeSubject?.id ?? ''}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600 font-medium"
            >
              {availableSubjects.length === 0 ? (
                <option value="">Tidak ada penugasan mapel pada kelas ini</option>
              ) : (
                availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.kode}] {s.nama}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cari Siswa</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Nama atau NIS siswa..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </div>

        {activeSubject && (
          <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-[#0B2240]">{activeSubject.nama}</span>
              <span className="mx-2 text-slate-300">|</span>
              <span>
                KKTP: <strong className="font-mono text-slate-900">{activeSubject.kktp}</strong>
              </span>
              <span className="mx-2 text-slate-300">|</span>
              <span>Bobot: Formatif 40% · Sumatif Lingkup 30% · SAS 30%</span>
            </div>

            {canEdit && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateDescriptions}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2240] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-sky-700" />
                  <span>Terapkan Deskripsi Otomatis</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAll}
                  disabled={saving}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                    hasUnsaved ? 'bg-sky-600 hover:bg-sky-700' : 'bg-[#0B2240] hover:bg-[#13345E]'
                  }`}
                >
                  {hasUnsaved ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                  <span>
                    {saving ? 'Menyimpan...' : hasUnsaved ? 'Simpan Perubahan Nilai' : 'Simpan Nilai'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-10">No</th>
                <th className="py-3 px-4 min-w-[200px]">Siswa</th>
                <th className="py-3 px-3 w-24 text-center">Formatif (40%)</th>
                <th className="py-3 px-3 w-24 text-center">Sumatif LM (30%)</th>
                <th className="py-3 px-3 w-24 text-center">SAS (30%)</th>
                <th className="py-3 px-3 w-24 text-center">Nilai Akhir</th>
                <th className="py-3 px-3 w-32">Ketercapaian</th>
                <th className="py-3 px-4 min-w-[300px]">Deskripsi Capaian Kompetensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {!activeSubject || classStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    {!activeSubject
                      ? 'Tidak ada mata pelajaran yang ditugaskan untuk Anda pada kelas ini.'
                      : 'Tidak ada siswa aktif pada kelas ini.'}
                  </td>
                </tr>
              ) : (
                classStudents.map((st, idx) => {
                  const row = drafts[st.id] ?? {
                    studentId: st.id,
                    formatif: '',
                    sumatifLingkup: '',
                    sumatifAkhir: '',
                    deskripsi: '',
                  };
                  const nilaiAkhir = calcNilaiAkhir(row.formatif, row.sumatifLingkup, row.sumatifAkhir);
                  const pred = getPredikat(nilaiAkhir, activeSubject?.kktp ?? 75);

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/60 align-top">
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums pt-4">{idx + 1}</td>
                      <td className="py-3 px-4 pt-3.5">
                        <p className="font-semibold text-slate-900">{st.nama}</p>
                        <p className="text-[11px] font-mono text-slate-500 tabular-nums">NIS: {st.nis}</p>
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={!canEdit}
                          value={row.formatif}
                          onChange={(e) => updateField(st.id, 'formatif', e.target.value)}
                          placeholder="-"
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 disabled:bg-slate-50"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={!canEdit}
                          value={row.sumatifLingkup}
                          onChange={(e) => updateField(st.id, 'sumatifLingkup', e.target.value)}
                          placeholder="-"
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 disabled:bg-slate-50"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={!canEdit}
                          value={row.sumatifAkhir}
                          onChange={(e) => updateField(st.id, 'sumatifAkhir', e.target.value)}
                          placeholder="-"
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 disabled:bg-slate-50"
                        />
                      </td>
                      <td className="py-3 px-3 text-center pt-4">
                        <span className="text-base font-bold font-mono text-[#0B2240] tabular-nums">
                          {nilaiAkhir !== null ? nilaiAkhir : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3 pt-4">
                        <span className={`text-xs font-semibold ${pred.colorClass}`}>{pred.label}</span>
                      </td>
                      <td className="py-3 px-4">
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={row.deskripsi}
                          onChange={(e) => updateField(st.id, 'deskripsi', e.target.value)}
                          placeholder="Ketik deskripsi atau klik Terapkan Deskripsi Otomatis..."
                          className="w-full py-1.5 px-2.5 text-xs text-slate-700 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 leading-relaxed disabled:bg-slate-50"
                        />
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
