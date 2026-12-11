import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { SchoolClass, TingkatKelas } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

const EMPTY_CLASS: Omit<SchoolClass, 'id'> = {
  namaKelas: '',
  tingkat: 'X',
  programKeahlian: 'Bisnis Daring dan Pemasaran',
  waliKelasId: null,
  academicYearId: null,
  ruang: 'Gedung A - R.102',
  kapasitas: 32,
};

export function ClassesPage() {
  const {
    currentUser,
    classes,
    teachers,
    students,
    activeAcademicYearId,
    addClass,
    updateClass,
    deleteClass,
  } = useRapor();

  const canEdit = getPermissions(currentUser?.role).canEditClasses;

  const [search, setSearch] = useState('');
  const [filterTingkat, setFilterTingkat] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SchoolClass, 'id'>>(EMPTY_CLASS);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classes.filter((c) => {
      const wali = teachers.find((t) => t.id === c.waliKelasId)?.nama.toLowerCase() ?? '';
      const matchQuery = !q || c.namaKelas.toLowerCase().includes(q) || wali.includes(q);
      const matchTingkat = filterTingkat === 'ALL' || c.tingkat === filterTingkat;
      return matchQuery && matchTingkat;
    });
  }, [classes, teachers, search, filterTingkat]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_CLASS,
      waliKelasId: teachers[0]?.id ?? null,
      academicYearId: activeAcademicYearId,
    });
    setModalOpen(true);
  };

  const openEdit = (cls: SchoolClass) => {
    setEditingId(cls.id);
    const { id: _id, ...rest } = cls;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaKelas.trim()) return;
    setSaving(true);
    const ok = editingId
      ? await updateClass({ id: editingId, ...form })
      : await addClass(form);
    setSaving(false);
    if (ok) setModalOpen(false);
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
              placeholder="Cari nama kelas atau wali kelas..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            {(['ALL', 'X', 'XI', 'XII'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTingkat(t)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  filterTingkat === t ? 'bg-white text-[#0B2240] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'ALL' ? 'Semua' : `Kelas ${t}`}
              </button>
            ))}
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kelas</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4">Nama Rombel</th>
                <th className="py-3 px-4">Tingkat</th>
                <th className="py-3 px-4">Program Keahlian</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-4">Ruang</th>
                <th className="py-3 px-4 text-right">Jumlah Siswa</th>
                {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="py-10 text-center text-slate-500">
                    Tidak ada data kelas.
                  </td>
                </tr>
              ) : (
                filtered.map((cls, idx) => {
                  const wali = teachers.find((t) => t.id === cls.waliKelasId);
                  const count = students.filter((s) => s.kelasId === cls.id).length;
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-[#0B2240]">{cls.namaKelas}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700">Tingkat {cls.tingkat}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{cls.programKeahlian}</td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-900">{wali?.nama ?? '-'}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{cls.ruang}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        <strong className="text-[#0B2240]">{count}</strong> / {cls.kapasitas}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEdit(cls)}
                            className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md cursor-pointer mr-1"
                            title="Edit kelas"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cls.id)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            title="Hapus kelas"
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
                {editingId ? 'Edit Data Kelas' : 'Tambah Rombongan Belajar'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kelas *</label>
                  <input
                    required
                    type="text"
                    value={form.namaKelas}
                    onChange={(e) => setForm({ ...form, namaKelas: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat</label>
                  <select
                    value={form.tingkat}
                    onChange={(e) => setForm({ ...form, tingkat: e.target.value as TingkatKelas })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="X">X</option>
                    <option value="XI">XI</option>
                    <option value="XII">XII</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Program Keahlian</label>
                  <input
                    type="text"
                    value={form.programKeahlian}
                    onChange={(e) => setForm({ ...form, programKeahlian: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Wali Kelas</label>
                  <select
                    value={form.waliKelasId ?? ''}
                    onChange={(e) => setForm({ ...form, waliKelasId: e.target.value || null })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="">-- Belum ditentukan --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ruang Belajar</label>
                  <input
                    type="text"
                    value={form.ruang}
                    onChange={(e) => setForm({ ...form, ruang: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas Maksimal</label>
                  <input
                    type="number"
                    min={1}
                    max={45}
                    value={form.kapasitas}
                    onChange={(e) => setForm({ ...form, kapasitas: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
                  />
                </div>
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
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambahkan Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteId && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B2240]">Hapus Rombongan Belajar</h3>
            <p className="text-sm text-slate-600 mt-2">
              Yakin ingin menghapus kelas <strong>{classes.find((c) => c.id === confirmDeleteId)?.namaKelas}</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteClass(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
