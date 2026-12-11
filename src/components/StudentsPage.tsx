import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { Student } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

const EMPTY_FORM: Omit<Student, 'id'> = {
  nis: '',
  nisn: '',
  nama: '',
  jenisKelamin: 'L',
  kelasId: '',
  tempatLahir: '',
  tanggalLahir: '2010-01-01',
  agama: 'Islam',
  alamat: '',
  namaOrtu: '',
  teleponOrtu: '',
  status: 'Aktif',
};

export function StudentsPage() {
  const {
    currentUser,
    students,
    classes,
    teachingAssignments,
    activeSemester,
    addStudent,
    updateStudent,
    deleteStudent,
  } = useRapor();

  const permissions = getPermissions(currentUser?.role);
  const canEdit = permissions.canEditStudents;

  // Scope classes for Wali Kelas or Guru Mata Pelajaran
  const visibleClasses = useMemo(() => {
    if (currentUser?.role === 'Wali Kelas' && currentUser.kelasAmpuanId) {
      return classes.filter((c) => c.id === currentUser.kelasAmpuanId);
    }
    if (currentUser?.role === 'Guru Mata Pelajaran' && currentUser.teacherId) {
      const assignedIds = new Set(
        teachingAssignments
          .filter((a) => a.teacherId === currentUser.teacherId && a.semester === activeSemester)
          .map((a) => a.classId)
      );
      if (assignedIds.size > 0) {
        return classes.filter((c) => assignedIds.has(c.id));
      }
    }
    return classes;
  }, [classes, currentUser, teachingAssignments, activeSemester]);

  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState<string>('ALL');
  const [filterJK, setFilterJK] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Student, 'id'>>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const visibleClassIdSet = useMemo(
    () => new Set(visibleClasses.map((c) => c.id)),
    [visibleClasses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (visibleClasses.length > 0 && !visibleClassIdSet.has(s.kelasId)) {
        return false;
      }
      const matchQuery =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q);
      const matchKelas = filterKelas === 'ALL' || s.kelasId === filterKelas;
      const matchJK = filterJK === 'ALL' || s.jenisKelamin === filterJK;
      return matchQuery && matchKelas && matchJK;
    });
  }, [students, visibleClasses.length, visibleClassIdSet, search, filterKelas, filterJK]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, kelasId: visibleClasses[0]?.id ?? classes[0]?.id ?? '' });
    setModalOpen(true);
  };

  const openEdit = (st: Student) => {
    setEditingId(st.id);
    const { id: _id, ...rest } = st;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.nis.trim() || !form.nisn.trim() || !form.kelasId) return;
    setSaving(true);
    const ok = editingId
      ? await updateStudent({ id: editingId, ...form })
      : await addStudent(form);
    setSaving(false);
    if (ok) setModalOpen(false);
  };

  const getClassName = (kelasId: string) => classes.find((c) => c.id === kelasId)?.namaKelas ?? '-';

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, atau NISN..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
            />
          </div>

          <select
            value={filterKelas}
            onChange={(e) => setFilterKelas(e.target.value)}
            aria-label="Filter berdasarkan kelas"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-sky-600"
          >
            <option value="ALL">Semua Kelas ({visibleClasses.length})</option>
            {visibleClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaKelas}
              </option>
            ))}
          </select>

          <select
            value={filterJK}
            onChange={(e) => setFilterJK(e.target.value)}
            aria-label="Filter berdasarkan jenis kelamin"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-sky-600"
          >
            <option value="ALL">Semua Gender</option>
            <option value="L">Laki-laki (L)</option>
            <option value="P">Perempuan (P)</option>
          </select>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Siswa</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Menampilkan <strong className="text-slate-900 tabular-nums">{filtered.length}</strong> siswa
          </span>
          {!canEdit && <span className="font-medium text-sky-800">Mode Baca Saja ({currentUser?.role})</span>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">L/P</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Tempat, Tgl Lahir</th>
                <th className="py-3 px-4">Orang Tua / Wali</th>
                <th className="py-3 px-4">Status</th>
                {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 9 : 8} className="py-10 text-center text-slate-500 text-sm">
                    Tidak ada data siswa yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((st, idx) => (
                  <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 font-mono tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <p className="font-mono text-xs font-semibold text-[#0B2240] tabular-nums">{st.nis}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">{st.nisn}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{st.nama}</td>
                    <td className="py-3 px-4 text-slate-700 font-mono text-xs">{st.jenisKelamin}</td>
                    <td className="py-3 px-4 font-medium text-sky-800 whitespace-nowrap">
                      {getClassName(st.kelasId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {st.tempatLahir}, <span className="font-mono tabular-nums">{st.tanggalLahir}</span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-medium text-slate-800">{st.namaOrtu}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{st.teleponOrtu}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          st.status === 'Aktif'
                            ? 'text-emerald-700'
                            : st.status === 'Lulus'
                            ? 'text-sky-700'
                            : 'text-amber-700'
                        }
                      >
                        {st.status}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(st)}
                          className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md transition-colors cursor-pointer mr-1"
                          title="Edit siswa"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(st.id)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          title="Hapus siswa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-base font-bold text-[#0B2240]">
                {editingId ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NIS *</label>
                  <input
                    required
                    type="text"
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NISN *</label>
                  <input
                    required
                    type="text"
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    required
                    type="text"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
                  <select
                    required
                    value={form.kelasId}
                    onChange={(e) => setForm({ ...form, kelasId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    {visibleClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.namaKelas}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    value={form.tempatLahir}
                    onChange={(e) => setForm({ ...form, tempatLahir: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={form.tanggalLahir}
                    onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agama</label>
                  <input
                    type="text"
                    value={form.agama}
                    onChange={(e) => setForm({ ...form, agama: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Student['status'] })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pindah">Pindah</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Orang Tua / Wali</label>
                  <input
                    type="text"
                    value={form.namaOrtu}
                    onChange={(e) => setForm({ ...form, namaOrtu: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon Orang Tua</label>
                  <input
                    type="text"
                    value={form.teleponOrtu}
                    onChange={(e) => setForm({ ...form, teleponOrtu: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Domisili</label>
                  <input
                    type="text"
                    value={form.alamat}
                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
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
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambahkan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteId && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B2240]">Konfirmasi Hapus Data Siswa</h3>
            <p className="text-sm text-slate-600 mt-2">
              Hapus data siswa <strong>{students.find((s) => s.id === confirmDeleteId)?.nama}</strong> secara permanen dari Supabase?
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
                  await deleteStudent(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Hapus Siswa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
