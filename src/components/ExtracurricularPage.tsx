import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { ExtracurricularRecord } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

const KEGIATAN_OPTIONS = [
  'Digital Entrepreneurship Club',
  'English Marketing Club',
  'Pramuka Penegak',
  'Paskibra Sekolah',
  'Futsal & Olahraga',
  'Rohani Islam (Rohis)',
];

export function ExtracurricularPage() {
  const {
    currentUser,
    classes,
    students,
    teachers,
    extracurriculars,
    activeSemester,
    activeAcademicYearId,
    addExtracurricular,
    updateExtracurricular,
    deleteExtracurricular,
  } = useRapor();

  const perms = getPermissions(currentUser?.role);
  const canEdit = perms.canEditExtracurricular;

  const isWaliKelas = currentUser?.role === 'Wali Kelas' && Boolean(currentUser.kelasAmpuanId);

  const availableClasses = useMemo(() => {
    if (isWaliKelas && currentUser?.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    return classes;
  }, [classes, currentUser, isWaliKelas]);

  const availableStudents = useMemo(() => {
    if (isWaliKelas && currentUser?.kelasAmpuanId) {
      return students.filter((s) => s.kelasId === currentUser.kelasAmpuanId && s.status === 'Aktif');
    }
    return students.filter((s) => s.status === 'Aktif');
  }, [students, currentUser, isWaliKelas]);

  const [filterKelasId, setFilterKelasId] = useState<string>(
    isWaliKelas ? availableClasses[0]?.id ?? 'ALL' : 'ALL'
  );
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ExtracurricularRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<
    Omit<ExtracurricularRecord, 'id' | 'semester' | 'academicYearId'>
  >({
    studentId: availableStudents[0]?.id ?? '',
    namaKegiatan: KEGIATAN_OPTIONS[0],
    pembina: teachers[0]?.nama ?? '',
    predikat: 'Sangat Baik',
    keterangan: '',
  });

  useEffect(() => {
    if (isWaliKelas && availableClasses[0]?.id) {
      setFilterKelasId(availableClasses[0].id);
    }
  }, [isWaliKelas, availableClasses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return extracurriculars.filter((e) => {
      if (e.semester !== activeSemester) return false;
      const st = availableStudents.find((s) => s.id === e.studentId);
      if (!st) return false;
      const matchKelas = filterKelasId === 'ALL' || st.kelasId === filterKelasId;
      const matchQuery =
        !q ||
        st.nama.toLowerCase().includes(q) ||
        e.namaKegiatan.toLowerCase().includes(q);
      return matchKelas && matchQuery;
    });
  }, [extracurriculars, availableStudents, activeSemester, filterKelasId, search]);

  const openAdd = () => {
    if (!canEdit) return;
    setEditingItem(null);
    setForm({
      studentId: availableStudents[0]?.id ?? '',
      namaKegiatan: KEGIATAN_OPTIONS[0],
      pembina: teachers[0]?.nama ?? '',
      predikat: 'Baik',
      keterangan: 'Mengikuti kegiatan ekstrakurikuler dengan antusias dan disiplin.',
    });
    setModalOpen(true);
  };

  const openEdit = (item: ExtracurricularRecord) => {
    if (!canEdit) return;
    setEditingItem(item);
    setForm({
      studentId: item.studentId,
      namaKegiatan: item.namaKegiatan,
      pembina: item.pembina,
      predikat: item.predikat,
      keterangan: item.keterangan,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !form.studentId || !form.namaKegiatan.trim()) return;
    setIsSaving(true);
    let ok = false;
    if (editingItem) {
      ok = await updateExtracurricular({
        ...editingItem,
        ...form,
        academicYearId: editingItem.academicYearId ?? activeAcademicYearId,
      });
    } else {
      ok = await addExtracurricular({
        ...form,
        academicYearId: activeAcademicYearId,
        semester: activeSemester,
      });
    }
    setIsSaving(false);
    if (ok) {
      setModalOpen(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canEdit) return;
    await deleteExtracurricular(id);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari siswa atau nama ekstrakurikuler..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
          <select
            value={filterKelasId}
            onChange={(e) => setFilterKelasId(e.target.value)}
            aria-label="Filter kelas"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-sky-600"
          >
            {!isWaliKelas && <option value="ALL">Semua Kelas</option>}
            {availableClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaKelas}
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            disabled={availableStudents.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Ekstrakurikuler</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4">Nama Siswa & Kelas</th>
                <th className="py-3 px-4">Kegiatan Ekstrakurikuler</th>
                <th className="py-3 px-4">Pembina</th>
                <th className="py-3 px-4">Predikat</th>
                <th className="py-3 px-4 min-w-[260px]">Keterangan Capaian</th>
                {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="py-10 text-center text-slate-500">
                    Belum ada data ekstrakurikuler untuk semester {activeSemester}.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const st = students.find((s) => s.id === item.studentId);
                  const cls = classes.find((c) => c.id === st?.kelasId);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{st?.nama ?? '-'}</p>
                        <p className="text-xs text-sky-800">{cls?.namaKelas ?? '-'}</p>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0B2240]">{item.namaKegiatan}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{item.pembina}</td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span
                          className={
                            item.predikat === 'Sangat Baik'
                              ? 'text-emerald-700'
                              : item.predikat === 'Baik'
                              ? 'text-sky-700'
                              : 'text-amber-700'
                          }
                        >
                          {item.predikat}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">
                        {item.keterangan}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md cursor-pointer mr-1"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {modalOpen && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B2240]">
                {editingItem ? 'Edit Penilaian Ekstrakurikuler' : 'Tambah Keikutsertaan Ekstrakurikuler'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Siswa</label>
                <select
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                >
                  {availableStudents.map((st) => {
                    const cls = classes.find((c) => c.id === st.kelasId);
                    return (
                      <option key={st.id} value={st.id}>
                        {st.nama} ({cls?.namaKelas})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Kegiatan
                </label>
                <select
                  value={form.namaKegiatan}
                  onChange={(e) => setForm({ ...form, namaKegiatan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                >
                  {KEGIATAN_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pembina</label>
                  <input
                    type="text"
                    value={form.pembina}
                    onChange={(e) => setForm({ ...form, pembina: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Predikat</label>
                  <select
                    value={form.predikat}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        predikat: e.target.value as ExtracurricularRecord['predikat'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="Sangat Baik">Sangat Baik</option>
                    <option value="Baik">Baik</option>
                    <option value="Cukup">Cukup</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
                <textarea
                  rows={3}
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
