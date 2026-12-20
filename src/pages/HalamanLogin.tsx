import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../contexts/AuthContext';
import type { ApiErrorResponse } from '../types/auth';

interface LoginFieldErrors {
  username?: string;
  password?: string;
}

interface LocationState {
  from?: { pathname: string };
}

export function HalamanLogin() {
  const { isAuthenticated, isInitializing, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isInitializing && isAuthenticated) {
    const redirectTo = (location.state as LocationState | null)?.from?.pathname || '/';
    return <Navigate to={redirectTo} replace />;
  }

  const inputKredensial = (nextUsername: string, nextPassword: string): void => {
    if (nextUsername !== username) {
      setUsername(nextUsername);
      if (fieldErrors.username) {
        setFieldErrors((prev) => ({ ...prev, username: undefined }));
      }
    }
    if (nextPassword !== password) {
      setPassword(nextPassword);
      if (fieldErrors.password) {
        setFieldErrors((prev) => ({ ...prev, password: undefined }));
      }
    }
    if (formError) setFormError(null);
  };

  const tampilPesanError = (pesanError: string): void => {
    setFormError(pesanError);
  };

  const klikLogin = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: LoginFieldErrors = {};
    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      nextErrors.username = 'Field wajib diisi';
    }
    if (!password.trim()) {
      nextErrors.password = 'Field wajib diisi';
    }

    if (nextErrors.username || nextErrors.password) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login({ username: trimmedUsername, password });
      const redirectTo = (location.state as LocationState | null)?.from?.pathname || '/';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof AxiosError) {
        const status = error.response?.status;
        const data = error.response?.data as ApiErrorResponse | undefined;

        if (status === 401) {
          tampilPesanError('Username atau password salah');
        } else if (status === 422) {
          const nextApiErrors: LoginFieldErrors = {};
          if (data?.errors?.username?.length) {
            nextApiErrors.username = 'Field wajib diisi';
          }
          if (data?.errors?.password?.length) {
            nextApiErrors.password = 'Field wajib diisi';
          }
          if (nextApiErrors.username || nextApiErrors.password) {
            setFieldErrors(nextApiErrors);
          } else {
            tampilPesanError(data?.message || 'Username atau password salah');
          }
        } else if (!error.response) {
          tampilPesanError(
            'Tidak dapat terhubung ke server. Periksa koneksi atau pastikan server API aktif.',
          );
        } else {
          tampilPesanError(data?.message || 'Terjadi kesalahan saat memproses login.');
        }
      } else {
        tampilPesanError('Terjadi kesalahan saat memproses login.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const tampilFormLogin = () => (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Top Accent Bar — Figma node 2:299 */}
      <div className="h-[5px] w-full bg-primary shrink-0" aria-hidden="true" />

      {/* Main Centered Container — ringkas agar utuh dalam 1 layar 1366x768 tanpa scroll */}
      <main className="flex-1 flex items-center justify-center px-4 py-4 sm:py-5">
        <div className="w-full max-w-[400px] flex flex-col gap-5">
          <BrandMark variant="login" />

          {/* Login Card — Figma node 2:322 */}
          <section
            aria-labelledby="login-heading"
            className="bg-surface border border-border rounded-card shadow-card p-6 flex flex-col gap-4"
          >
            <div className="flex flex-col gap-0.5">
              <h1
                id="login-heading"
                className="text-[22px] leading-[28px] font-bold tracking-[-0.025em] text-text-primary"
              >
                Login
              </h1>
              <p className="text-[13px] leading-[19px] text-text-secondary">
                Masuk untuk mengelola operasional Toko Putra Sentosa
              </p>
            </div>

            <form
              onSubmit={klikLogin}
              noValidate
              className="flex flex-col gap-4"
              data-testid="login-form"
            >
              {formError && (
                <div
                  role="alert"
                  data-testid="login-form-error"
                  className="flex items-start gap-2 rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-[13px] leading-[18px] text-danger"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Username Field — Figma node 2:329 */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-username"
                  className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                >
                  Username{' '}
                  <span className="text-danger font-normal" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-text-placeholder">
                    <User className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => inputKredensial(event.target.value, password)}
                    placeholder="Masukkan username"
                    aria-invalid={Boolean(fieldErrors.username)}
                    aria-describedby={
                      fieldErrors.username ? 'login-username-error' : undefined
                    }
                    className={`h-[40px] w-full rounded-control border bg-surface pl-9 pr-3.5 text-[14px] leading-[20px] text-text-primary placeholder:text-text-placeholder transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.username
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                </div>
                {fieldErrors.username && (
                  <p
                    id="login-username-error"
                    role="alert"
                    data-testid="login-username-error"
                    className="text-[12px] leading-[16px] text-danger"
                  >
                    {fieldErrors.username}
                  </p>
                )}
              </div>

              {/* Password Field — Figma node 2:340 */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-[13.5px] leading-[18px] font-semibold text-text-primary"
                >
                  Password{' '}
                  <span className="text-danger font-normal" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-text-placeholder">
                    <Lock className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => inputKredensial(username, event.target.value)}
                    placeholder="Masukkan password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'login-password-error' : undefined
                    }
                    className={`h-[40px] w-full rounded-control border bg-surface pl-9 pr-10 text-[14px] leading-[20px] text-text-primary placeholder:text-text-placeholder transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 pl-2 text-text-placeholder hover:text-text-secondary transition-colors focus:outline-none focus-visible:text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="login-password-error"
                    role="alert"
                    data-testid="login-password-error"
                    className="text-[12px] leading-[16px] text-danger"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Submit Button — Figma node 2:355 */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 w-full h-[40px] px-4 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-65 disabled:cursor-not-allowed text-white text-[14px] leading-[20px] font-semibold shadow-card transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  'Masuk'
                )}
              </button>
            </form>

            {/* Info Box Non-Intrusif — Figma node 2:358 */}
            <div className="pt-3.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-[12px] leading-[16px] text-text-secondary">
              <div className="flex items-center gap-[6px]">
                <span
                  className="h-2 w-2 rounded-full bg-success shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Aktor: <strong className="font-bold text-text-primary">Pemilik Usaha</strong>
                </span>
              </div>
              <span>Sesi aktif terproteksi</span>
            </div>
          </section>

          {/* Footer — Figma node 2:365 */}
          <footer className="text-center text-[12px] leading-[16px] text-text-secondary">
            &copy; 2026 Toko Putra Sentosa.
          </footer>
        </div>
      </main>
    </div>
  );

  return tampilFormLogin();
}
