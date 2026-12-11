import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { CocurricularRecord } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

const DEFAULT_TEMA = 'Kewirausahaan Digital: Membangun Toko Daring Berkelanjutan';
const DEFAULT_DIMENSI = 'Kreativitas, Kolaborasi, dan Bernalar Kritis';

export function CocurricularPage() {
  const {
    currentUser,
    classes,
    students,
    cocurriculars,
    activeSemester,
    activeAcademicYearId,
    upsertCocurricular,
  } = useRapor();

  const perms = getPermissions(currentUser?.role);
  const canEdit = perms.canEditCocurricular;

  const availableClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser]);

  const [selectedKelasId, setSelectedKelasId] = useState<string>(availableClasses[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<
    Omit<CocurricularRecord, 'id' | 'studentId' | 'semester' | 'academicYearId'>
  >({
    temaProjek: DEFAULT_TEMA,
    dimensi: DEFAULT_DIMENSI,
    predikat: 'Berkembang Sesuai Harapan',
    catatan: '',
  });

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

  const openEdit = (studentId: string) => {
    if (!canEdit) return;
    const existing = cocurriculars.find(
      (c) => c.studentId === studentId && c.semester === activeSemester
    );
    setEditingStudentId(studentId);
    setForm({
      temaProjek: existing?.temaProjek ?? DEFAULT_TEMA,
      dimensi: existing?.dimensi ?? DEFAULT_DIMENSI,
      predikat: existing?.predikat ?? 'Berkembang Sesuai Harapan',
      catatan:
        existing?.catatan ??
        'Menunjukkan perkembangan positif dalam merancang projek kewirausahaan digital dan kolaborasi tim.',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudentId || !canEdit) return;
    setIsSaving(true);
    const ok = await upsertCocurricular({
      studentId: editingStudentId,
      academicYearId: activeAcademicYearId,
      semester: activeSemester,
      ...form,
    });
    setIsSaving(false);
    if (ok) {
      setEditingStudentId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
        <p className="text-xs text-slate-500">
          Kokurikuler · Projek Pembelajaran Mendalam Semester {activeSemester}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4 min-w-[180px]">Siswa</th>
                <th className="py-3 px-4 min-w-[220px]">Tema Projek & Dimensi</th>
                <th className="py-3 px-4 w-44">Predikat Capaian</th>
                <th className="py-3 px-4 min-w-[260px]">Catatan Proses Projek</th>
                {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 6 : 5} className="py-10 text-center text-slate-500">
                    Tidak ada siswa aktif pada kelas terpilih.
                  </td>
                </tr>
              ) : (
                classStudents.map((st, idx) => {
                  const rec = cocurriculars.find(
                    (c) => c.studentId === st.id && c.semester === activeSemester
                  );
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
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-[#0B2240]">
                          {rec?.temaProjek ?? DEFAULT_TEMA}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {rec?.dimensi ?? DEFAULT_DIMENSI}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        {rec ? (
                          <span
                            className={
                              rec.predikat === 'Sangat Berkembang'
                                ? 'text-emerald-700'
                                : rec.predikat === 'Berkembang Sesuai Harapan'
                                ? 'text-sky-700'
                                : 'text-amber-700'
                            }
                          >
                            {rec.predikat}
                          </span>
                        ) : (
                          <span className="text-slate-400">Belum dinilai</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 leading-relaxed">
                        {rec?.catatan ?? 'Belum ada catatan projek kokurikuler pada semester ini.'}
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEdit(st.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2240] bg-slate-100 hover:bg-sky-50 hover:text-sky-700 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Nilai</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingStudentId && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B2240]">Penilaian Kokurikuler</h3>
                <p className="text-xs text-slate-500">
                  {students.find((s) => s.id === editingStudentId)?.nama} · Semester {activeSemester}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudentId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tema Projek</label>
                <input
                  required
                  type="text"
                  value={form.temaProjek}
                  onChange={(e) => setForm({ ...form, temaProjek: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dimensi Profil Lulusan
                </label>
                <input
                  required
                  type="text"
                  value={form.dimensi}
                  onChange={(e) => setForm({ ...form, dimensi: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Predikat Capaian
                </label>
                <select
                  value={form.predikat}
                  onChange={(e) =>
                    setForm({ ...form, predikat: e.target.value as CocurricularRecord['predikat'] })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                >
                  <option value="Sangat Berkembang">Sangat Berkembang</option>
                  <option value="Berkembang Sesuai Harapan">Berkembang Sesuai Harapan</option>
                  <option value="Sedang Berkembang">Sedang Berkembang</option>
                  <option value="Mulai Berkembang">Mulai Berkembang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Proses Projek
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.catatan}
                  onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingStudentId(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Penilaian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
