import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Info, Plus, Save } from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { ReportSettings, SemesterType } from '../types/rapor';
import { getPermissions } from '../utils/raporHelpers';

type IdType = 'NIP' | 'NUPTK' | 'NUKS';

function parseHeadmasterId(raw: string): { idType: IdType; idNumber: string } {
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

function formatHeadmasterId(idType: IdType, idNumber: string): string {
  const clean = idNumber.trim();
  if (!clean || clean === '-') return '-';
  return `${idType}. ${clean}`;
}

export function SettingsPage() {
  const {
    currentUser,
    settings,
    academicYears,
    updateSettings,
    addAcademicYear,
    setActiveAcademicYear,
  } = useRapor();

  const perms = getPermissions(currentUser?.role);
  const canEdit = perms.canEditSettings;

  const [form, setForm] = useState<ReportSettings>(settings);
  const [kepsekIdType, setKepsekIdType] = useState<IdType>('NIP');
  const [kepsekIdNumber, setKepsekIdNumber] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  const [newTahun, setNewTahun] = useState('2026/2027');
  const [newSemester, setNewSemester] = useState<SemesterType>('Ganjil');
  const [newIsActive, setNewIsActive] = useState(true);
  const [isAddingAy, setIsAddingAy] = useState(false);

  useEffect(() => {
    setForm(settings);
    const parsed = parseHeadmasterId(settings.nipKepalaSekolah);
    setKepsekIdType(parsed.idType);
    setKepsekIdNumber(parsed.idNumber);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setIsSaving(true);
    await updateSettings({
      ...form,
      nipKepalaSekolah: formatHeadmasterId(kepsekIdType, kepsekIdNumber),
    });
    setIsSaving(false);
  };

  const handleAddAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !newTahun.trim()) return;
    setIsAddingAy(true);
    const ok = await addAcademicYear({
      tahunPelajaran: newTahun.trim(),
      semester: newSemester,
      isActive: newIsActive,
    });
    setIsAddingAy(false);
    if (ok) {
      setNewTahun('');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {!canEdit && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-xs text-sky-900">
          <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <p>
            Anda masuk sebagai <strong>{currentUser?.role}</strong>. Pengaturan rapor dan tahun
            pelajaran ditampilkan dalam mode baca saja. Perubahan hanya dapat dilakukan oleh
            Administrator Kurikulum.
          </p>
        </div>
      )}

      {/* Academic Years Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0B2240] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-700" />
              <span>Manajemen Tahun Pelajaran</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar periode akademik tersimpan di Supabase (<code className="font-mono">academic_years</code>).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {academicYears.length === 0 ? (
            <p className="text-xs text-slate-500 sm:col-span-2">
              Belum ada data tahun pelajaran pada tabel <code className="font-mono">academic_years</code>.
            </p>
          ) : (
            academicYears.map((ay) => (
              <div
                key={ay.id}
                className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                  ay.isActive
                    ? 'bg-sky-50/70 border-sky-300'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#0B2240] font-mono">
                    {ay.tahunPelajaran}
                  </p>
                  <p className="text-xs text-slate-600">Semester {ay.semester}</p>
                </div>
                {ay.isActive ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Aktif
                  </span>
                ) : (
                  canEdit && (
                    <button
                      type="button"
                      onClick={() => setActiveAcademicYear(ay.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#0B2240] bg-white hover:bg-sky-100 border border-slate-300 rounded-md cursor-pointer"
                    >
                      Aktifkan
                    </button>
                  )
                )}
              </div>
            ))
          )}
        </div>

        {canEdit && (
          <form
            onSubmit={handleAddAcademicYear}
            className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tambah Tahun Pelajaran
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: 2027/2028"
                value={newTahun}
                onChange={(e) => setNewTahun(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="w-full sm:w-40">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={newSemester}
                onChange={(e) => setNewSemester(e.target.value as SemesterType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newIsActive}
                onChange={(e) => setNewIsActive(e.target.checked)}
                className="w-4 h-4 accent-[#0B2240] rounded"
              />
              <span>Langsung Aktif</span>
            </label>
            <button
              type="submit"
              disabled={isAddingAy}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingAy ? 'Menambah...' : 'Tambah Periode'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Main Report Settings Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-bold text-[#0B2240]">Identitas Sekolah & Kurikulum</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Informasi ini tampil pada header aplikasi dan kop resmi dokumen rapor cetak.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah</label>
            <input
              type="text"
              required
              disabled={!canEdit}
              value={form.namaSekolah}
              onChange={(e) => setForm({ ...form, namaSekolah: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NPSN</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang</label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.jenjang}
              onChange={(e) => setForm({ ...form, jenjang: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Program Keahlian
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.programKeahlian}
              onChange={(e) => setForm({ ...form, programKeahlian: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kurikulum Aktif
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.kurikulum}
              onChange={(e) => setForm({ ...form, kurikulum: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Sekolah
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={form.alamatSekolah}
              onChange={(e) => setForm({ ...form, alamatSekolah: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="text-base font-bold text-[#0B2240]">
            Periode Penilaian & Penandatanganan Rapor
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Pelajaran
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={form.tahunPelajaran}
                onChange={(e) => setForm({ ...form, tahunPelajaran: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester Default
              </label>
              <select
                disabled={!canEdit}
                value={form.semesterAktif}
                onChange={(e) =>
                  setForm({ ...form, semesterAktif: e.target.value as SemesterType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Pembagian Rapor
              </label>
              <input
                type="date"
                disabled={!canEdit}
                value={form.tanggalRapor}
                onChange={(e) => setForm({ ...form, tanggalRapor: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kota Tanda Tangan
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={form.kota}
                onChange={(e) => setForm({ ...form, kota: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={form.namaKepalaSekolah}
                onChange={(e) => setForm({ ...form, namaKepalaSekolah: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIP / NUPTK / NUKS Kepala Sekolah
              </label>
              <div className="flex gap-1.5">
                <select
                  disabled={!canEdit}
                  value={kepsekIdType}
                  onChange={(e) => setKepsekIdType(e.target.value as IdType)}
                  aria-label="Jenis Nomor Identitas Kepala Sekolah"
                  className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 text-[#0B2240] focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                >
                  <option value="NIP">NIP</option>
                  <option value="NUPTK">NUPTK</option>
                  <option value="NUKS">NUKS</option>
                </select>
                <input
                  type="text"
                  disabled={!canEdit}
                  placeholder="Nomor atau -"
                  value={kepsekIdNumber}
                  onChange={(e) => setKepsekIdNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-sky-600 disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-3">
          <h3 className="text-base font-bold text-[#0B2240]">Opsi Komponen Dokumen Rapor</h3>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={form.tampilkanKKTP}
              onChange={(e) => setForm({ ...form, tampilkanKKTP: e.target.checked })}
              className="w-4 h-4 accent-[#0B2240] rounded"
            />
            <span>
              Tampilkan kolom KKTP (Kriteria Ketercapaian Tujuan Pembelajaran) di tabel nilai
            </span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={form.tampilkanKokurikuler}
              onChange={(e) => setForm({ ...form, tampilkanKokurikuler: e.target.checked })}
              className="w-4 h-4 accent-[#0B2240] rounded"
            />
            <span>Tampilkan bagian Capaian Kokurikuler / Projek Pembelajaran Mendalam</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={form.tampilkanEkstrakurikuler}
              onChange={(e) => setForm({ ...form, tampilkanEkstrakurikuler: e.target.checked })}
              className="w-4 h-4 accent-[#0B2240] rounded"
            />
            <span>Tampilkan tabel kegiatan Ekstrakurikuler</span>
          </label>
        </div>

        {canEdit && (
          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Rapor'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
