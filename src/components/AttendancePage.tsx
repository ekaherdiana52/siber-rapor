import React, { useEffect, useMemo, useState } from 'react';
import { Check, Save, Search } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { getPermissions } from '../utils/raporHelpers';

interface AttendanceDraft {
  studentId: string;
  sakit: number;
  izin: number;
  alpha: number;
  hariEfektif: number;
}

export function AttendancePage() {
  const {
    currentUser,
    classes,
    students,
    attendance,
    activeSemester,
    activeAcademicYearId,
    upsertAttendanceBatch,
  } = useRapor();

  const perms = getPermissions(currentUser?.role);
  const canEdit = perms.canEditAttendance;

  const availableClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser]);

  const [selectedKelasId, setSelectedKelasId] = useState<string>(availableClasses[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, AttendanceDraft>>({});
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
    const next: Record<string, AttendanceDraft> = {};
    students
      .filter((s) => s.kelasId === selectedKelasId && s.status === 'Aktif')
      .forEach((st) => {
        const rec = attendance.find((a) => a.studentId === st.id && a.semester === activeSemester);
        next[st.id] = {
          studentId: st.id,
          sakit: rec?.sakit ?? 0,
          izin: rec?.izin ?? 0,
          alpha: rec?.alpha ?? 0,
          hariEfektif: rec?.hariEfektif ?? (activeSemester === 'Ganjil' ? 112 : 108),
        };
      });
    setDrafts(next);
    setHasUnsaved(false);
  }, [selectedKelasId, activeSemester, students, attendance]);

  const updateVal = (
    studentId: string,
    field: keyof Omit<AttendanceDraft, 'studentId'>,
    raw: string
  ) => {
    if (!canEdit) return;
    const val = Math.max(0, Math.min(200, Number(raw) || 0));
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? { studentId, sakit: 0, izin: 0, alpha: 0, hariEfektif: 112 }),
        [field]: val,
      },
    }));
    setHasUnsaved(true);
  };

  const handleSaveAll = async () => {
    if (!canEdit) return;
    const records = Object.values(drafts).map((d) => ({
      studentId: d.studentId,
      academicYearId: activeAcademicYearId,
      semester: activeSemester,
      sakit: d.sakit,
      izin: d.izin,
      alpha: d.alpha,
      hariEfektif: d.hariEfektif,
    }));
    if (records.length === 0) return;

    setIsSaving(true);
    const ok = await upsertAttendanceBatch(records);
    setIsSaving(false);
    if (ok) {
      setHasUnsaved(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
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
              placeholder="Cari nama atau NIS siswa..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            disabled={isSaving || classStudents.length === 0}
            onClick={handleSaveAll}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
              hasUnsaved ? 'bg-sky-600 hover:bg-sky-700' : 'bg-[#0B2240] hover:bg-[#13345E]'
            }`}
          >
            {hasUnsaved ? <Save className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            <span>
              {isSaving
                ? 'Menyimpan...'
                : hasUnsaved
                ? 'Simpan Perubahan Absensi'
                : 'Simpan Absensi'}
            </span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4">NIS</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4 text-center">Sakit (Hari)</th>
                <th className="py-3 px-4 text-center">Izin (Hari)</th>
                <th className="py-3 px-4 text-center">Tanpa Keterangan (Hari)</th>
                <th className="py-3 px-4 text-center">Hari Efektif</th>
                <th className="py-3 px-4 text-right">Total Absen</th>
                <th className="py-3 px-4 text-right">Kehadiran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    Tidak ada siswa aktif pada kelas terpilih.
                  </td>
                </tr>
              ) : (
                classStudents.map((st, idx) => {
                  const row = drafts[st.id] ?? {
                    studentId: st.id,
                    sakit: 0,
                    izin: 0,
                    alpha: 0,
                    hariEfektif: 112,
                  };
                  const totalAbsen = row.sakit + row.izin + row.alpha;
                  const hadirPct =
                    row.hariEfektif > 0
                      ? Math.max(
                          0,
                          Math.round(((row.hariEfektif - totalAbsen) / row.hariEfektif) * 1000) / 10
                        )
                      : 100;

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {st.nis}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{st.nama}</td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={0}
                          max={150}
                          disabled={!canEdit}
                          value={row.sakit}
                          onChange={(e) => updateVal(st.id, 'sakit', e.target.value)}
                          aria-label={`Sakit ${st.nama}`}
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={0}
                          max={150}
                          disabled={!canEdit}
                          value={row.izin}
                          onChange={(e) => updateVal(st.id, 'izin', e.target.value)}
                          aria-label={`Izin ${st.nama}`}
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={0}
                          max={150}
                          disabled={!canEdit}
                          value={row.alpha}
                          onChange={(e) => updateVal(st.id, 'alpha', e.target.value)}
                          aria-label={`Tanpa Keterangan ${st.nama}`}
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={1}
                          max={200}
                          disabled={!canEdit}
                          value={row.hariEfektif}
                          onChange={(e) => updateVal(st.id, 'hariEfektif', e.target.value)}
                          aria-label={`Hari efektif ${st.nama}`}
                          className="w-20 mx-auto block text-center py-1.5 px-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 tabular-nums">
                        {totalAbsen} hari
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        <span
                          className={
                            hadirPct >= 95
                              ? 'text-emerald-700'
                              : hadirPct >= 85
                              ? 'text-sky-700'
                              : 'text-red-700'
                          }
                        >
                          {hadirPct}%
                        </span>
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
