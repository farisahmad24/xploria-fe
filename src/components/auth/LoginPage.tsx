import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Mail } from 'lucide-react';
import Alert from '@/components/common/Alert';
import logoHorizontal from '@/assets/logo/logo_horizontal.svg';
import { findRegistrationByEmail, getReview } from '@/lib/mitraRegistration';
import {
  DEFAULT_PASSWORD,
  endMitraSession,
  endStaffSession,
  findRoleByEmail,
  getChangedMitraPasswordHash,
  getChangedStaffPasswordHash,
  hashPassword,
  startMitraSession,
  verifyPassword,
} from '@/lib/profile';
import { beginStaffSession } from '@/lib/staffSession';
import { findStaffByEmail, findTraveler } from '@/lib/staff';
import type { UserRole } from '@/types/roles';

type LoginPageProps = {
  onLogin: (role: UserRole) => void;
  onRegister: () => void;
  onShowStatus: (email: string) => void;
  /** Akun wisatawan yang belum menjadi staf aktif (undangan / penjelasan). */
  onShowStaffGate: (email: string) => void;
};

const WRONG_CREDENTIALS = 'Email atau password salah.';

export default function LoginPage({ onLogin, onRegister, onShowStatus, onShowStaffGate }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  /** Mengembalikan pesan galat, atau '' jika berhasil masuk. Simulasi: belum ada backend. */
  const signIn = async (): Promise<string> => {
    endMitraSession();
    endStaffSession();
    const role = findRoleByEmail(email);
    if (role) {
      if (!(await verifyPassword(role, password))) return WRONG_CREDENTIALS;
      if (role === 'admin' || role === 'kasir') {
        // Akun contoh staf mengikuti pengaturan Manajer.
        const record = findStaffByEmail(`${role}.wisata1@xploria.com`);
        if (record?.status !== 'active') return 'Akses stafmu tidak aktif. Hubungi Manajer tempat wisata.';
        onLogin(beginStaffSession(record, true));
        return '';
      }
      onLogin(role);
      return '';
    }

    const registration = findRegistrationByEmail(email);
    if (!registration) {
      const traveler = findTraveler(email);
      if (!traveler) return WRONG_CREDENTIALS;
      const expected = getChangedStaffPasswordHash(traveler.email) ?? (await hashPassword(DEFAULT_PASSWORD));
      if ((await hashPassword(password)) !== expected) return WRONG_CREDENTIALS;
      if (!traveler.verified) return 'Email akun ini belum diverifikasi. Verifikasi lewat aplikasi Xploria dulu.';
      const record = findStaffByEmail(traveler.email);
      const owner = record && findRegistrationByEmail(record.placeAccount);
      if (record?.status === 'active' && owner && getReview(owner).status !== 'ACTIVE') {
        return 'Akun tempat wisata ini sedang tidak aktif. Hubungi Manajer.';
      }
      if (record?.status === 'active') onLogin(beginStaffSession(record, false));
      else onShowStaffGate(traveler.email);
      return '';
    }
    if (!registration.passwordHash) {
      return 'Pengajuan ini dibuat sebelum password disimpan. Silakan ajukan ulang.';
    }
    const expected = getChangedMitraPasswordHash(registration.email) ?? registration.passwordHash;
    if ((await hashPassword(password)) !== expected) return WRONG_CREDENTIALS;
    // Mitra mengikuti keputusan Super Admin: hanya yang aktif masuk dasbor Manajer.
    if (getReview(registration).status !== 'ACTIVE') {
      onShowStatus(registration.email);
      return '';
    }
    startMitraSession({
      email: registration.email,
      fullName: registration.fullName,
      phone: registration.whatsapp,
      destinationName: registration.destinationName,
      passwordHash: registration.passwordHash,
    });
    onLogin('Manajer');
    return '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    try {
      setError(await signIn());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#EBF0F8] p-3 sm:p-6 lg:p-10 font-sans">
      {/* ── Outer Card Frame: Fixed consistent height & width on desktop ── */}
      <div className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-[32px] sm:rounded-[40px] bg-white shadow-2xl shadow-blue-900/10 min-h-[600px] lg:h-[660px] lg:flex-row">
        {/* ── LEFT SIDE: Form & Branding (Consistent Height) ── */}
        <div className="relative z-10 flex flex-1 flex-col justify-between bg-white px-7 py-8 sm:px-12 sm:py-9 h-full">
          <div>
            {/* Top Bar: Brand & Navigation */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoHorizontal}
                  alt="Xploria Logo"
                  className="h-9 w-auto max-w-[180px] object-contain select-none drop-shadow-xs"
                />
              </div>

            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center py-8">
            {/* Header Titles */}
            <div>
              <span className="mb-4 block text-2xl font-black uppercase leading-tight tracking-tight text-[#286EF2] sm:text-3xl lg:text-[34px]">
                SELAMAT DATANG
              </span>
              <h1 className="text-xl font-black text-slate-900 sm:text-2xl lg:text-[28px] tracking-tight leading-tight">
                Masuk ke akun
              </h1>
            </div>

            {/* Form Fields Container */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3">
              {/* Email Field */}
              <div className="relative rounded-2xl bg-[#F4F7FC] px-4 py-2 border border-transparent transition-all focus-within:border-[#286EF2] focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100/60">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="nama@xploria.com"
                  autoComplete="username"
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none pr-6"
                />
                <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400/80 pointer-events-none" />
              </div>

              {/* Password Field */}
              <div className="relative rounded-2xl bg-[#F4F7FC] px-4 py-2 border border-transparent transition-all focus-within:border-[#286EF2] focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100/60">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none pr-6"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  aria-expanded={showForgotHelp}
                  onClick={() => setShowForgotHelp((open) => !open)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-[#286EF2] transition"
                >
                  Lupa kata sandi?
                </button>
              </div>
              {showForgotHelp && (
                <Alert tone="info">
                  Hubungi pengelola wisata Anda atau admin Xploria untuk mengatur ulang kata sandi.
                </Alert>
              )}
              {error && (
                <Alert tone="error">{error}</Alert>
              )}

              <button
                type="submit"
                disabled={checking}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#286EF2] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-[#1a5adb] disabled:opacity-70"
              >
                <span>{checking ? 'Memeriksa...' : 'Masuk'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="pt-2 text-center text-xs sm:text-sm text-slate-500">
                Belum punya akun?{' '}
                <button type="button" onClick={onRegister} className="font-bold text-[#286EF2] hover:underline">
                  Daftarkan akun
                </button>
              </p>
            </form>
          </div>

          {/* Footer Copyright */}
          <div className="pt-4 border-t border-slate-100/80">
            <p className="text-[11px] text-slate-400">
              © 2026 Xploria Tourism Network • Sistem Manajemen Tiket Wisata
            </p>
          </div>
        </div>

        {/* ── RIGHT SIDE: Scenic Tourism Coastal Rock & Organic Wave Divider (Consistent Frame) ── */}
        <div className="relative hidden w-full lg:flex lg:w-[48%] h-full overflow-hidden bg-slate-900 select-none">
          {/* Nature Scenic Image: Pantai Karang Gigi Hiu */}
          <img
            src="/login.png"
            alt="Destinasi Wisata Pantai Karang"
            className="h-full w-full object-cover object-center filter saturate-[1.08] contrast-[1.03]"
          />

          {/* Gentle gradient overlay for atmospheric depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

          {/* ── SVG Organic Wave Divider ── */}
          <svg
            className="absolute top-0 -left-1 bottom-0 h-full w-[150px] pointer-events-none z-10"
            viewBox="0 0 150 640"
            preserveAspectRatio="none"
          >
            {/* Dashed Guideline Curve */}
            <path
              d="M 50 0 C 18 160, 125 300, 48 450 C 12 530, 85 590, 25 640"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1.8"
              strokeDasharray="4 6"
            />
            {/* White Organic Wave Fill */}
            <path
              d="M 0 0 L 85 0 C 42 160, 150 300, 72 450 C 28 530, 105 590, 50 640 L 0 640 Z"
              fill="#FFFFFF"
            />
          </svg>


        </div>
      </div>

    </div>
  );
}
