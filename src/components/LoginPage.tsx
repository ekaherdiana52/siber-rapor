import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  Database,
  Lock,
  Mail,
} from 'lucide-react';
import { useRapor } from '../context/RaporContext';
import { isSupabaseConfigured, SUPABASE_URL } from '../lib/supabase';
import { SchoolLogo } from './SchoolLogo';

export function LoginPage() {
  const { signInWithSupabase, settings } = useRapor();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Mohon masukkan email dan kata sandi akun Anda.');
      return;
    }
    setError('');
    setSubmitting(true);
    const result = await signInWithSupabase(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Navy Panel */}
      <div className="lg:w-[46%] bg-[#0B2240] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #38BDF8 1px, transparent 1px), linear-gradient(to bottom, #38BDF8 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3.5">
            <SchoolLogo className="w-12 h-12 shrink-0" variant="light" />
            <div>
              <p className="text-lg font-bold tracking-tight text-white leading-tight">SIBER-RAPOR</p>
              <p className="text-xs text-sky-300">
                Sistem Informasi Berbasis Elektronik untuk Rapor Sekolah
              </p>
            </div>
          </div>

          <div className="mt-12 lg:mt-16 max-w-lg">
            <p className="text-xs font-medium text-sky-300 tracking-wide mb-3">
              {settings.namaSekolah} · Tahun Pelajaran {settings.tahunPelajaran}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              Pengelolaan Rapor Digital Terintegrasi Pembelajaran Mendalam
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              Portal resmi pengelolaan rapor Kurikulum Merdeka Program Keahlian{' '}
              <span className="text-white font-medium">{settings.programKeahlian}</span> untuk
              Administrator Kurikulum, Kepala Sekolah, Wali Kelas, dan Guru Mata Pelajaran.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex items-start gap-3">
            <BookOpenCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Kurikulum Merdeka</p>
              <p className="text-xs text-slate-300 mt-0.5">
                Mendukung capaian Pembelajaran Mendalam kelas X, XI, dan XII.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Terhubung ke Supabase</p>
              <p className="text-xs text-slate-300 mt-0.5">
                Autentikasi terenkripsi dan sinkronisasi data rapor berbasis peran.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7 sm:p-9">
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-[#0B2240] tracking-tight">Masuk ke Portal Sekolah</h2>
            <p className="text-sm text-slate-500 mt-1">
              Gunakan akun email dan kata sandi yang terdaftar di sistem sekolah.
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div className="leading-relaxed">
                <p className="font-semibold">Kunci Anon Supabase belum terpasang</p>
                <p className="mt-0.5">
                  Tambahkan <span className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</span> pada
                  pengaturan environment/Secrets untuk terhubung ke{' '}
                  <span className="font-mono">{SUPABASE_URL}</span>.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Sekolah
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@smkbic.sch.id"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="w-full mt-2 py-2.5 px-4 bg-[#0B2240] hover:bg-[#13345E] disabled:opacity-50 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>{submitting ? 'Memverifikasi Akun...' : 'Masuk ke SIBER-RAPOR'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
            Hak akses halaman dan pengelolaan data disesuaikan secara otomatis berdasarkan peran profil Anda
            (Administrator Kurikulum, Kepala Sekolah, Wali Kelas, atau Guru Mata Pelajaran).
          </p>
        </div>
      </div>
    </div>
  );
}
