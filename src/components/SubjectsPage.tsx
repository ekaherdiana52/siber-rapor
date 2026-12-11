import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { KelompokMapel, Subject, TingkatKelas } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

const EMPTY_SUBJECT: Omit<Subject, 'id'> = {
  kode: '',
  nama: '',
  kelompok: 'Kejuruan',
  tingkat: ['X', 'XI', 'XII'],
  guruId: null,
  kktp: 75,
  jpPerMinggu: 4,
  capaianPembelajaran: '',
};

export function SubjectsPage() {
  const {
    currentUser,
    subjects,
    teachers,
    classes,
    teachingAssignments,
    activeSemester,
    activeAcademicYearId,
    addSubject,
    updateSubject,
    deleteSubject,
    addTeachingAssignment,
    deleteTeachingAssignment,
  } = useRapor();

  const permissions = getPermissions(currentUser?.role);
  const canEditSubjects = permissions.canEditSubjects;
  const canEditAssignments = permissions.canEditTeachingAssignments;

  const [tab, setTab] = useState<'mapel' | 'penugasan'>('mapel');
  const [search, setSearch] = useState('');
  const [filterKelompok, setFilterKelompok] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Subject, 'id'>>(EMPTY_SUBJECT);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Teaching assignment modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    teacherId: teachers[0]?.id ?? '',
    subjectId: subjects[0]?.id ?? '',
    classId: classes[0]?.id ?? '',
  });

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (currentUser?.role === 'Guru Mata Pelajaran' && currentUser.teacherId) {
        const assignedSubIds = new Set(
          teachingAssignments
            .filter((a) => a.teacherId === currentUser.teacherId)
            .map((a) => a.subjectId)
        );
        if (assignedSubIds.size > 0 && !assignedSubIds.has(s.id) && s.guruId !== currentUser.teacherId) {
          return false;
        }
      }
      const matchQuery = !q || s.nama.toLowerCase().includes(q) || s.kode.toLowerCase().includes(q);
      const matchKelompok = filterKelompok === 'ALL' || s.kelompok === filterKelompok;
      return matchQuery && matchKelompok;
    });
  }, [subjects, search, filterKelompok, currentUser, teachingAssignments]);

  const filteredAssignments = useMemo(() => {
    return teachingAssignments.filter((a) => {
      if (a.semester !== activeSemester) return false;
      if (currentUser?.role === 'Guru Mata Pelajaran' && currentUser.teacherId) {
        return a.teacherId === currentUser.teacherId;
      }
      return true;
    });
  }, [teachingAssignments, activeSemester, currentUser]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_SUBJECT, guruId: teachers[0]?.id ?? null });
    setModalOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditingId(sub.id);
    const { id: _id, ...rest } = sub;
    setForm(rest);
    setModalOpen(true);
  };

  const toggleTingkat = (t: TingkatKelas) => {
    setForm((prev) => {
      const exists = prev.tingkat.includes(t);
      const next = exists ? prev.tingkat.filter((item) => item !== t) : [...prev.tingkat, t];
      return { ...prev, tingkat: next.length > 0 ? next : [t] };
    });
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.kode.trim()) return;
    setSaving(true);
    const ok = editingId
      ? await updateSubject({ id: editingId, ...form })
      : await addSubject(form);
    setSaving(false);
    if (ok) setModalOpen(false);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.teacherId || !assignForm.subjectId || !assignForm.classId) return;
    setSaving(true);
    const ok = await addTeachingAssignment({
      ...assignForm,
      academicYearId: activeAcademicYearId,
      semester: activeSemester,
    });
    setSaving(false);
    if (ok) setAssignModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setTab('mapel')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'mapel' ? 'bg-white text-[#0B2240] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Mata Pelajaran ({filteredSubjects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('penugasan')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                tab === 'penugasan' ? 'bg-white text-[#0B2240] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Penugasan Mengajar ({filteredAssignments.length})
            </button>
          </div>

          {tab === 'mapel' && (
            <>
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode atau nama mapel..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <select
                value={filterKelompok}
                onChange={(e) => setFilterKelompok(e.target.value)}
                aria-label="Filter kelompok mata pelajaran"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-sky-600"
              >
                <option value="ALL">Semua Kelompok</option>
                <option value="Umum">Kelompok Umum</option>
                <option value="Kejuruan">Kelompok Kejuruan</option>
                <option value="Muatan Lokal">Muatan Lokal</option>
              </select>
            </>
          )}
        </div>

        {tab === 'mapel' && canEditSubjects && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Mata Pelajaran</span>
          </button>
        )}

        {tab === 'penugasan' && canEditAssignments && (
          <button
            type="button"
            onClick={() => {
              setAssignForm({
                teacherId: teachers[0]?.id ?? '',
                subjectId: subjects[0]?.id ?? '',
                classId: classes[0]?.id ?? '',
              });
              setAssignModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Penugasan Mengajar</span>
          </button>
        )}
      </div>

      {tab === 'mapel' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Mata Pelajaran & Capaian Pembelajaran</th>
                  <th className="py-3 px-4">Kelompok</th>
                  <th className="py-3 px-4">Tingkat</th>
                  <th className="py-3 px-4">Guru Koordinator</th>
                  <th className="py-3 px-4 text-right">KKTP</th>
                  <th className="py-3 px-4 text-right">JP/Mg</th>
                  {canEditSubjects && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSubjects.map((sub) => {
                  const guru = teachers.find((t) => t.id === sub.guruId);
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors align-top">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-sky-800 whitespace-nowrap">
                        {sub.kode}
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="font-semibold text-slate-900">{sub.nama}</p>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{sub.capaianPembelajaran}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {sub.kelompok}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {sub.tingkat.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{guru?.nama ?? '-'}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#0B2240] tabular-nums">
                        {sub.kktp}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {sub.jpPerMinggu}
                      </td>
                      {canEditSubjects && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEdit(sub)}
                            className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md cursor-pointer mr-1"
                            title="Edit mata pelajaran"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sub.id)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            title="Hapus mata pelajaran"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12">No</th>
                  <th className="py-3 px-4">Guru Pengajar</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Kelas / Rombel</th>
                  <th className="py-3 px-4">Semester</th>
                  {canEditAssignments && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={canEditAssignments ? 6 : 5} className="py-10 text-center text-slate-500">
                      Belum ada penugasan mengajar tercatat pada Semester {activeSemester}.
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((a, idx) => {
                    const guru = teachers.find((t) => t.id === a.teacherId);
                    const sub = subjects.find((s) => s.id === a.subjectId);
                    const cls = classes.find((c) => c.id === a.classId);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{guru?.nama ?? '-'}</td>
                        <td className="py-3 px-4 text-xs text-slate-800">
                          <span className="font-mono text-sky-800 mr-1.5">{sub?.kode}</span>
                          {sub?.nama ?? '-'}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#0B2240]">{cls?.namaKelas ?? '-'}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{a.semester}</td>
                        {canEditAssignments && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => deleteTeachingAssignment(a.id)}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                              title="Hapus penugasan"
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
      )}

      {/* Subject Modal */}
      {modalOpen && canEditSubjects && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B2240]">
                {editingId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Mapel *</label>
                  <input
                    required
                    type="text"
                    value={form.kode}
                    onChange={(e) => setForm({ ...form, kode: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kelompok</label>
                  <select
                    value={form.kelompok}
                    onChange={(e) => setForm({ ...form, kelompok: e.target.value as KelompokMapel })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="Umum">Umum</option>
                    <option value="Kejuruan">Kejuruan</option>
                    <option value="Muatan Lokal">Muatan Lokal</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Mata Pelajaran *</label>
                  <input
                    required
                    type="text"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Guru Koordinator</label>
                  <select
                    value={form.guruId ?? ''}
                    onChange={(e) => setForm({ ...form, guruId: e.target.value || null })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="">-- Pilih Guru --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kelas</label>
                  <div className="flex items-center gap-2 pt-1">
                    {(['X', 'XI', 'XII'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleTingkat(t)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                          form.tingkat.includes(t)
                            ? 'bg-[#0B2240] text-white border-[#0B2240]'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">KKTP</label>
                    <input
                      type="number"
                      min={50}
                      max={100}
                      value={form.kktp}
                      onChange={(e) => setForm({ ...form, kktp: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">JP/Minggu</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={form.jpPerMinggu}
                      onChange={(e) => setForm({ ...form, jpPerMinggu: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Capaian Pembelajaran Mendalam
                  </label>
                  <textarea
                    rows={3}
                    value={form.capaianPembelajaran}
                    onChange={(e) => setForm({ ...form, capaianPembelajaran: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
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
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambahkan Mapel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teaching Assignment Modal */}
      {assignModalOpen && canEditAssignments && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B2240]">Tambah Penugasan Mengajar</h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAssignment} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Guru Pengajar</label>
                <select
                  required
                  value={assignForm.teacherId}
                  onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
                <select
                  required
                  value={assignForm.subjectId}
                  onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.kode}] {s.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas / Rombel</label>
                <select
                  required
                  value={assignForm.classId}
                  onChange={(e) => setAssignForm({ ...assignForm, classId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.namaKelas}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Penugasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteId && canEditSubjects && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B2240]">Hapus Mata Pelajaran</h3>
            <p className="text-sm text-slate-600 mt-2">
              Yakin ingin menghapus mata pelajaran{' '}
              <strong>{subjects.find((s) => s.id === confirmDeleteId)?.nama}</strong>?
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
                  await deleteSubject(confirmDeleteId);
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
