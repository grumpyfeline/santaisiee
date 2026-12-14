import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';

export function AuthPage() {
  const { navigate, loginUser, registerAccount, selectRoleAndEnter } = useSantaiSie();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState<'form' | 'role'>('form');

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState(false);

  const [signupName, setSignupName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupFeedback, setSignupFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleActivateTab = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setStep('form');
    setLoginError(false);
    setSignupFeedback(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = loginUser(loginUsername, loginPassword);
    if (!ok) {
      setLoginError(true);
      return;
    }
    setLoginError(false);
    setStep('role');
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerAccount(signupName, signupUsername, signupPassword);
    setSignupFeedback(res);
    if (res.ok) {
      setLoginUsername(signupUsername.trim());
      setSignupName('');
      setSignupUsername('');
      setSignupPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased flex flex-col justify-between">
      {/* Minimal Auth Header */}
      <header className="border-b border-light-outline-variant bg-light-surface">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin h-20 flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md whitespace-nowrap shrink-0"
          >
            <span
              className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-lg"
              aria-hidden="true"
            >
              S
            </span>
            <span className="font-headline text-title-lg text-light-on-surface">Santai Sie!</span>
          </button>
          <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
            Portal Event Organiser &amp; Panitia
          </span>
        </div>
      </header>

      {/* Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-gutter-md py-12">
        <div className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg text-left">
          <div className="flex flex-col gap-gutter-xs text-left">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Masuk ke Sistem Santai Sie!
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left text-pretty">
              Masukkan username dan kata sandi Anda. Setelah sistem memverifikasi data pengguna, pilih peran untuk masuk
              ke dasbor manajemen atau menu operasional.
            </p>
          </div>

          {/* Tab Switcher: Log In / Sign Up */}
          {step === 'form' && (
            <div
              role="tablist"
              aria-label="Pilih mode akun"
              className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => handleActivateTab('login')}
                className={`py-2 px-4 rounded-full font-label text-label-lg transition-colors duration-120 whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => handleActivateTab('signup')}
                className={`py-2 px-4 rounded-full font-label text-label-lg transition-colors duration-120 whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Daftar Akun
              </button>
            </div>
          )}

          {/* Panel 1: Log In */}
          {step === 'form' && mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-gutter-md text-left" noValidate>
              <label className="flex flex-col gap-gutter-xs text-left">
                <span className="font-label text-label-lg text-light-on-surface">Username</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <input
                    id="login-username"
                    type="text"
                    name="loginUsername"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    required
                    aria-describedby="login-user-hint"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </div>
                <span id="login-user-hint" className="font-body text-body-sm text-light-on-surface-variant">
                  Contoh: raka_nuanu atau crew_gerbang
                </span>
              </label>

              <label className="flex flex-col gap-gutter-xs text-left">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg text-light-on-surface">Password</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="font-label text-label-sm text-light-primary hover:underline"
                  >
                    {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="loginPassword"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    aria-describedby="login-pw-hint"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </div>
                <span id="login-pw-hint" className="font-body text-body-sm text-light-on-surface-variant">
                  Contoh akun demo: password123 (kosongkan kata sandi untuk menguji alur verifikasi gagal)
                </span>
              </label>

              {loginError && (
                <p
                  className="font-body text-body-sm text-light-on-error-container bg-light-error-container px-4 py-2.5 rounded-lg text-left"
                  role="alert"
                >
                  Verifikasi gagal: Username atau Password belum valid. Silakan periksa kembali data pengguna Anda.
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 mt-gutter-xs"
              >
                <span>Verifikasi &amp; Masuk</span>
              </button>
            </form>
          )}

          {/* Step 2: Pilih Peran */}
          {step === 'role' && (
            <section className="flex flex-col gap-gutter-md text-left" aria-live="polite">
              <div className="p-gutter-md rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  verified_user
                </span>
                <span className="font-label text-label-lg">
                  Verifikasi berhasil. Pilih peran Anda untuk melanjutkan:
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <button
                  type="button"
                  onClick={() => selectRoleAndEnter('admin')}
                  className="p-gutter-md rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex flex-col gap-gutter-sm text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  <span className="w-10 h-10 rounded-lg bg-primary-soft text-light-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      admin_panel_settings
                    </span>
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">Event Organizer (Admin)</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                    Masuk ke Dashboard Manajemen: pantau kapasitas area, atur queue, dan crowd monitoring.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => selectRoleAndEnter('staff')}
                  className="p-gutter-md rounded-xl border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex flex-col gap-gutter-sm text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  <span className="w-10 h-10 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      badge
                    </span>
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">Panitia / Staff (On-ground)</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                    Akses Menu Operasional: lihat tugas, info venue, notifikasi real-time, dan lapor kendala.
                  </p>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="self-start font-label text-label-sm text-light-primary hover:underline"
              >
                ← Ganti akun pengguna
              </button>
            </section>
          )}

          {/* Panel 2: Sign Up */}
          {step === 'form' && mode === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-gutter-md text-left" noValidate>
              <label className="flex flex-col gap-gutter-xs text-left">
                <span className="font-label text-label-lg text-light-on-surface">Nama Lengkap</span>
                <input
                  type="text"
                  name="signupName"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  required
                  aria-describedby="signup-name-hint"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
                <span id="signup-name-hint" className="font-body text-body-sm text-light-on-surface-variant">
                  Nama penanggung jawab atau staf
                </span>
              </label>

              <label className="flex flex-col gap-gutter-xs text-left">
                <span className="font-label text-label-lg text-light-on-surface">Username</span>
                <input
                  type="text"
                  name="signupUsername"
                  value={signupUsername}
                  onChange={(e) => setSignupUsername(e.target.value)}
                  required
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs text-left">
                <span className="font-label text-label-lg text-light-on-surface">Buat Password</span>
                <input
                  type="password"
                  name="signupPassword"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  required
                  aria-describedby="signup-pw-hint"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
                <span id="signup-pw-hint" className="font-body text-body-sm text-light-on-surface-variant">
                  Minimal 8 karakter dengan huruf dan angka
                </span>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 mt-gutter-xs"
              >
                <span>Daftarkan Akun</span>
              </button>

              {signupFeedback && (
                <p
                  className={`font-body text-body-sm px-4 py-2.5 rounded-lg text-left ${
                    signupFeedback.ok
                      ? 'text-light-on-secondary-container bg-light-secondary-container'
                      : 'text-light-on-error-container bg-light-error-container'
                  }`}
                  role="status"
                >
                  {signupFeedback.message}
                </p>
              )}
            </form>
          )}
        </div>
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low py-gutter-md">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin flex items-center justify-between">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            © 2026 Santai Sie! • Event Venue Management
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">Akses Admin &amp; Panitia</span>
        </div>
      </footer>
    </div>
  );
}
