import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { Teacher } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

type IdType = 'NIP' | 'NUPTK' | 'NUKS';

function parseTeacherId(raw: string): { idType: IdType; idNumber: string } {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^(NIP|NUPTK|NUKS)\.?\s*(.*)$/i);
  if (match) {
    return {
      idType: match[1].toUpperCase() as IdType,
      idNumber: match[2].trim(),
    };
  }
  return { idType: 'NIP', idNumber: trimmed };
}

function formatTeacherId(idType: IdType, idNumber: string): string {
  const clean = idNumber.trim();
  if (!clean || clean === '-') return '-';
  return `${idType}. ${clean}`;
}

const EMPTY_TEACHER: Omit<Teacher, 'id'> = {
  nip: '',
  nama: '',
  jenisKelamin: 'L',
  jabatan: '',
  bidangStudi: '',
  email: '',
  telepon: '',
  status: 'Tetap',
};

export function TeachersPage() {
  const { currentUser, teachers, addTeacher, updateTeacher, deleteTeacher } = useRapor();
  const canEdit = getPermissions(currentUser?.role).canEditTeachers;

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Teacher, 'id'>>(EMPTY_TEACHER);
  const [idType, setIdType] = useState<IdType>('NIP');
  const [idNumber, setIdNumber] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchQuery =
        !q ||
        t.nama.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.bidangStudi.toLowerCase().includes(q) ||
        t.jabatan.toLowerCase().includes(q);
      const matchStatus = filterStatus === 'ALL' || t.status === filterStatus;
      return matchQuery && matchStatus;
    });
  }, [teachers, search, filterStatus]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_TEACHER);
    setIdType('NIP');
    setIdNumber('');
    setModalOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditingId(t.id);
    const { id: _id, ...rest } = t;
    const parsed = parseTeacherId(t.nip);
    setIdType(parsed.idType);
    setIdNumber(parsed.idNumber);
    setForm(rest);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedNip = formatTeacherId(idType, idNumber);
    if (!form.nama.trim() || !formattedNip) return;
    setSaving(true);
    const payload = { ...form, nip: formattedNip };
    const ok = editingId
      ? await updateTeacher({ id: editingId, ...payload })
      : await addTeacher(payload);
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
              placeholder="Cari nama guru, NIP/NUPTK/NUKS, atau mapel..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter status kepegawaian guru"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-sky-600"
          >
            <option value="ALL">Semua Status ({teachers.length})</option>
            <option value="Tetap">Guru Tetap</option>
            <option value="Honorer">Honorer</option>
            <option value="Tamu Industri">Tamu Industri</option>
          </select>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B2240] hover:bg-[#13345E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Guru</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4">NIP / NUPTK / NUKS</th>
                <th className="py-3 px-4">Nama & Gelar</th>
                <th className="py-3 px-4">Jabatan / Tugas</th>
                <th className="py-3 px-4">Bidang Studi Ampuan</th>
                <th className="py-3 px-4">Kontak</th>
                <th className="py-3 px-4">Status</th>
                {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="py-10 text-center text-slate-500">
                    Tidak ada data guru yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">{t.nip}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{t.nama}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{t.jabatan}</td>
                    <td className="py-3 px-4 text-xs text-sky-800 font-medium">{t.bidangStudi}</td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-slate-700">{t.email}</p>
                      <p className="text-[11px] font-mono text-slate-500">{t.telepon}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span className={t.status === 'Tetap' ? 'text-emerald-700' : 'text-sky-700'}>
                        {t.status}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md cursor-pointer mr-1"
                          title="Edit guru"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                          title="Hapus guru"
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
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B2240]">
                {editingId ? 'Edit Data Guru' : 'Tambah Data Guru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Identitas (NIP / NUPTK / NUKS) *
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      value={idType}
                      onChange={(e) => setIdType(e.target.value as IdType)}
                      aria-label="Jenis Nomor Identitas"
                      className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 text-[#0B2240] focus:outline-none focus:border-sky-600"
                    >
                      <option value="NIP">NIP</option>
                      <option value="NUPTK">NUPTK</option>
                      <option value="NUKS">NUKS</option>
                    </select>
                    <input
                      required
                      type="text"
                      placeholder="Nomor atau -"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Kepegawaian</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Teacher['status'] })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Honorer">Honorer</option>
                    <option value="Tamu Industri">Tamu Industri</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                  <input
                    required
                    type="text"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={form.jenisKelamin}
                    onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan / Tugas</label>
                  <input
                    type="text"
                    value={form.jabatan}
                    onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bidang Studi Ampuan</label>
                  <input
                    type="text"
                    value={form.bidangStudi}
                    onChange={(e) => setForm({ ...form, bidangStudi: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon</label>
                  <input
                    type="text"
                    value={form.telepon}
                    onChange={(e) => setForm({ ...form, telepon: e.target.value })}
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
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambahkan Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteId && canEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B2240]">Hapus Data Guru</h3>
            <p className="text-sm text-slate-600 mt-2">
              Hapus data <strong>{teachers.find((t) => t.id === confirmDeleteId)?.nama}</strong> dari database?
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
                  await deleteTeacher(confirmDeleteId);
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
