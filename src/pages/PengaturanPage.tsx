import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ReceiptText,
  RefreshCw,
  Save,
  ShieldCheck,
  Store,
} from 'lucide-react';
import api, { AUTH_UNAUTHORIZED_EVENT, clearStoredAuth } from '../lib/api';
import { extractApiError } from '../lib/format';
import type { ApiSuccessResponse } from '../types/auth';
import type { InformasiToko, PengaturanData } from '../types/transaksi';
import type {
  UpdatePasswordPayload,
  UpdateTokoPayload,
} from '../types/analitik';
import { Modal } from '../components/ui/Modal';

interface TokoFormState {
  nama_toko: string;
  alamat: string;
  no_hp: string;
  footer_nota: string;
}

interface PasswordFormState {
  password_lama: string;
  password_baru: string;
  password_baru_confirmation: string;
}

const INITIAL_PASSWORD_STATE: PasswordFormState = {
  password_lama: '',
  password_baru: '',
  password_baru_confirmation: '',
};

export function PengaturanPage() {
  const navigate = useNavigate();

  const [pengaturan, setPengaturan] = useState<PengaturanData | null>(null);
  const [tokoForm, setTokoForm] = useState<TokoFormState>({
    nama_toko: '',
    alamat: '',
    no_hp: '',
    footer_nota: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Save Toko state
  const [tokoFieldErrors, setTokoFieldErrors] = useState<Record<string, string>>({});
  const [tokoFeedback, setTokoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isSavingToko, setIsSavingToko] = useState(false);

  // Modal Ganti Password (node-id=60-866)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>(
    INITIAL_PASSWORD_STATE,
  );
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwFieldErrors, setPwFieldErrors] = useState<Record<string, string>>({});
  const [pwFormError, setPwFormError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    let isActive = true;

    api
      .get<ApiSuccessResponse<PengaturanData>>('/pengaturan')
      .then((res) => {
        if (!isActive) return;
        const data = res.data.data;
        setPengaturan(data);
        setTokoForm({
          nama_toko: data.informasi_toko?.nama_toko ?? '',
          alamat: data.informasi_toko?.alamat ?? '',
          no_hp: data.informasi_toko?.no_hp ?? '',
          footer_nota: data.informasi_toko?.footer_nota ?? '',
        });
        setPageError(null);
      })
      .catch((error) => {
        if (!isActive) return;
        const extracted = extractApiError(
          error,
          'Gagal memuat data pengaturan sistem.',
        );
        setPageError(extracted.message);
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [reloadNonce]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setPageError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleSaveToko = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTokoFeedback(null);

    const nextErrors: Record<string, string> = {};
    const nama = tokoForm.nama_toko.trim();
    const alamat = tokoForm.alamat.trim();
    const noHp = tokoForm.no_hp.trim();

    if (!nama) nextErrors.nama_toko = 'Field wajib diisi';
    if (!alamat) nextErrors.alamat = 'Field wajib diisi';
    if (!noHp) nextErrors.no_hp = 'Field wajib diisi';

    if (Object.keys(nextErrors).length > 0) {
      setTokoFieldErrors(nextErrors);
      return;
    }

    const payload: UpdateTokoPayload = {
      nama_toko: nama,
      alamat,
      no_hp: noHp,
      footer_nota: tokoForm.footer_nota.trim() || null,
    };

    setTokoFieldErrors({});
    setIsSavingToko(true);

    try {
      const res = await api.put<ApiSuccessResponse<InformasiToko>>(
        '/pengaturan/toko',
        payload,
      );
      const updated = res.data.data;
      setPengaturan((prev) =>
        prev ? { ...prev, informasi_toko: updated } : prev,
      );
      setTokoForm({
        nama_toko: updated.nama_toko,
        alamat: updated.alamat,
        no_hp: updated.no_hp,
        footer_nota: updated.footer_nota ?? '',
      });
      setTokoFeedback({
        type: 'success',
        message: res.data.message || 'Informasi toko berhasil diperbarui.',
      });
    } catch (error) {
      const extracted = extractApiError(
        error,
        'Gagal memperbarui informasi toko.',
      );
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setTokoFieldErrors(extracted.fieldErrors);
      } else {
        setTokoFeedback({
          type: 'error',
          message: extracted.message,
        });
      }
    } finally {
      setIsSavingToko(false);
    }
  };

  const openPasswordModal = () => {
    setPasswordForm(INITIAL_PASSWORD_STATE);
    setShowOldPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setPwFieldErrors({});
    setPwFormError(null);
    setIsPasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPwFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!passwordForm.password_lama) {
      nextErrors.password_lama = 'Field wajib diisi';
    }
    if (!passwordForm.password_baru) {
      nextErrors.password_baru = 'Field wajib diisi';
    } else if (passwordForm.password_baru.length < 8) {
      nextErrors.password_baru = 'Password baru minimal 8 karakter';
    }
    if (!passwordForm.password_baru_confirmation) {
      nextErrors.password_baru_confirmation = 'Field wajib diisi';
    } else if (
      passwordForm.password_baru &&
      passwordForm.password_baru !== passwordForm.password_baru_confirmation
    ) {
      nextErrors.password_baru_confirmation =
        'Konfirmasi password baru tidak cocok';
    }

    if (Object.keys(nextErrors).length > 0) {
      setPwFieldErrors(nextErrors);
      return;
    }

    const payload: UpdatePasswordPayload = {
      password_lama: passwordForm.password_lama,
      password_baru: passwordForm.password_baru,
      password_baru_confirmation: passwordForm.password_baru_confirmation,
    };

    setPwFieldErrors({});
    setIsSavingPassword(true);

    try {
      await api.put<{ success: true; message: string }>(
        '/pengaturan/password',
        payload,
      );
      // Backend mencabut seluruh token saat password berubah; arahkan ke /login.
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      setIsPasswordModalOpen(false);
      navigate('/login', { replace: true });
    } catch (error) {
      const extracted = extractApiError(
        error,
        'Gagal mengubah password akun.',
      );
      if (extracted.status === 422 && Object.keys(extracted.fieldErrors).length > 0) {
        setPwFieldErrors(extracted.fieldErrors);
      } else {
        setPwFormError(extracted.message);
      }
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5">
      <p className="text-[13px] leading-[18px] text-text-secondary">
        Kelola identitas Toko Putra Sentosa, catatan footer nota cetak, dan keamanan password akun pemilik.
      </p>

      {/* Error Banner */}
      {pageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-[13.5px] text-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pageError}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-control border border-danger-border bg-surface px-3 py-1 text-[12.5px] font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat ulang</span>
          </button>
        </div>
      )}

      {/* Notice if pengaturan_toko (id=1) belum tersedia di database */}
      {!isLoading && !pageError && pengaturan && pengaturan.informasi_toko === null && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-control border border-warning-border bg-warning-soft px-4 py-2.5 text-[13px] leading-[18px] text-warning"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Record awal <code className="font-semibold">pengaturan_toko</code> (id = 1) belum tersedia di database backend. Jalankan seeder pengaturan toko di backend agar pembaruan informasi toko dapat tersimpan.
          </span>
        </div>
      )}

      {/* Feedback Banner */}
      {tokoFeedback && (
        <div
          role="status"
          data-testid="pengaturan-feedback"
          className={`flex items-center justify-between gap-3 rounded-control border px-4 py-2.5 text-[13px] leading-[18px] ${
            tokoFeedback.type === 'success'
              ? 'border-success-border bg-success-soft text-success'
              : 'border-danger-border bg-danger-soft text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {tokoFeedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{tokoFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setTokoFeedback(null)}
            className="text-[12px] font-semibold underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <div className="h-64 rounded-card bg-surface border border-border animate-pulse" />
          <div className="h-36 rounded-card bg-surface border border-border animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Bagian 1 & 2: Informasi Toko + Pengaturan Nota (disimpan atomik via PUT /pengaturan/toko) */}
          <form
            onSubmit={handleSaveToko}
            noValidate
            className="lg:col-span-8 flex flex-col gap-5"
            data-testid="pengaturan-toko-form"
          >
            {/* Bagian 1: Informasi Toko */}
            <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3.5 border-b border-border-subtle">
                <span className="h-8 w-8 rounded-control bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[15.5px] font-bold text-text-primary">
                    Informasi Toko
                  </h2>
                  <p className="text-[12px] text-text-secondary">
                    Tampil pada kop nota penjualan dan header cetak laporan
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="toko-nama"
                    className="text-[13.5px] font-semibold text-text-primary"
                  >
                    Nama Toko <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="toko-nama"
                    name="nama_toko"
                    type="text"
                    maxLength={100}
                    value={tokoForm.nama_toko}
                    onChange={(event) => {
                      setTokoForm((prev) => ({
                        ...prev,
                        nama_toko: event.target.value,
                      }));
                      if (tokoFieldErrors.nama_toko) {
                        setTokoFieldErrors((prev) => ({ ...prev, nama_toko: '' }));
                      }
                    }}
                    aria-invalid={Boolean(tokoFieldErrors.nama_toko)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                      tokoFieldErrors.nama_toko
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {tokoFieldErrors.nama_toko && (
                    <p role="alert" className="text-[12px] text-danger">
                      {tokoFieldErrors.nama_toko}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="toko-hp"
                    className="text-[13.5px] font-semibold text-text-primary"
                  >
                    No. HP / Telepon <span className="text-danger font-normal">*</span>
                  </label>
                  <input
                    id="toko-hp"
                    name="no_hp"
                    type="tel"
                    maxLength={20}
                    value={tokoForm.no_hp}
                    onChange={(event) => {
                      setTokoForm((prev) => ({
                        ...prev,
                        no_hp: event.target.value,
                      }));
                      if (tokoFieldErrors.no_hp) {
                        setTokoFieldErrors((prev) => ({ ...prev, no_hp: '' }));
                      }
                    }}
                    aria-invalid={Boolean(tokoFieldErrors.no_hp)}
                    className={`h-[40px] w-full rounded-control border bg-surface px-3 text-[14px] text-text-primary tabular-nums focus:outline-none focus:ring-2 ${
                      tokoFieldErrors.no_hp
                        ? 'border-danger focus:border-danger focus:ring-danger/15'
                        : 'border-border focus:border-primary focus:ring-primary-ring'
                    }`}
                  />
                  {tokoFieldErrors.no_hp && (
                    <p role="alert" className="text-[12px] text-danger">
                      {tokoFieldErrors.no_hp}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="toko-alamat"
                  className="text-[13.5px] font-semibold text-text-primary"
                >
                  Alamat Toko <span className="text-danger font-normal">*</span>
                </label>
                <textarea
                  id="toko-alamat"
                  name="alamat"
                  rows={2}
                  maxLength={255}
                  value={tokoForm.alamat}
                  onChange={(event) => {
                    setTokoForm((prev) => ({
                      ...prev,
                      alamat: event.target.value,
                    }));
                    if (tokoFieldErrors.alamat) {
                      setTokoFieldErrors((prev) => ({ ...prev, alamat: '' }));
                    }
                  }}
                  aria-invalid={Boolean(tokoFieldErrors.alamat)}
                  className={`w-full rounded-control border bg-surface px-3 py-2 text-[14px] text-text-primary focus:outline-none focus:ring-2 ${
                    tokoFieldErrors.alamat
                      ? 'border-danger focus:border-danger focus:ring-danger/15'
                      : 'border-border focus:border-primary focus:ring-primary-ring'
                  }`}
                />
                {tokoFieldErrors.alamat && (
                  <p role="alert" className="text-[12px] text-danger">
                    {tokoFieldErrors.alamat}
                  </p>
                )}
              </div>
            </section>

            {/* Bagian 2: Pengaturan Nota */}
            <section className="bg-surface border border-border rounded-card shadow-card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3.5 border-b border-border-subtle">
                <span className="h-8 w-8 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                  <ReceiptText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[15.5px] font-bold text-text-primary">
                    Pengaturan Nota
                  </h2>
                  <p className="text-[12px] text-text-secondary">
                    Pesan tambahan pada bagian bawah nota cetak pelanggan (opsional)
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="toko-footer-nota"
                  className="text-[13.5px] font-semibold text-text-primary"
                >
                  Footer Nota
                </label>
                <textarea
                  id="toko-footer-nota"
                  name="footer_nota"
                  rows={2}
                  maxLength={255}
                  value={tokoForm.footer_nota}
                  onChange={(event) =>
                    setTokoForm((prev) => ({
                      ...prev,
                      footer_nota: event.target.value,
                    }))
                  }
                  placeholder="Contoh: Terima kasih telah berbelanja di Toko Putra Sentosa."
                  className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-ring"
                />
                {tokoFieldErrors.footer_nota && (
                  <p role="alert" className="text-[12px] text-danger">
                    {tokoFieldErrors.footer_nota}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-border-subtle flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingToko}
                  className="inline-flex items-center gap-2 rounded-control bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-65 px-4 py-2 text-[13.5px] font-semibold text-white shadow-card transition-colors"
                >
                  {isSavingToko ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isSavingToko ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                </button>
              </div>
            </section>
          </form>

          {/* Bagian 3: Akun & Password (tanpa ubah username) */}
          <aside className="lg:col-span-4 bg-surface border border-border rounded-card shadow-card p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 pb-3.5 border-b border-border-subtle">
              <span className="h-8 w-8 rounded-control bg-success-soft text-success flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[15.5px] font-bold text-text-primary">
                  Akun &amp; Password
                </h2>
                <p className="text-[12px] text-text-secondary">
                  Aktor tunggal Pemilik Usaha
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-text-secondary">
                Username Aktif
              </span>
              <div className="h-[40px] rounded-control border border-border-subtle bg-canvas px-3 flex items-center justify-between text-[14px] font-semibold text-text-primary">
                <span>{pengaturan?.akun_pemilik.username ?? '-'}</span>
                <span className="text-[11px] font-medium text-text-secondary">
                  Tidak dapat diubah
                </span>
              </div>
            </div>

            <p className="text-[12.5px] leading-[18px] text-text-secondary">
              Mengganti password akan memverifikasi password lama terlebih dahulu dan mengeluarkan seluruh sesi aktif demi keamanan.
            </p>

            <button
              type="button"
              onClick={openPasswordModal}
              className="w-full inline-flex items-center justify-center gap-2 rounded-control border border-primary bg-surface px-4 py-2 text-[13.5px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors shadow-card"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Ganti Password</span>
            </button>
          </aside>
        </div>
      )}

      {/* Modal Ganti Password (node-id=60-866) */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => !isSavingPassword && setIsPasswordModalOpen(false)}
        title="Ganti Password"
        subtitle="Masukkan password lama dan password baru minimal 8 karakter."
        maxWidthClass="max-w-[440px]"
        testId="ganti-password-modal"
      >
        <form
          onSubmit={handlePasswordSubmit}
          noValidate
          className="flex flex-col gap-4"
        >
          {pwFormError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-[13px] leading-[18px] text-danger"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{pwFormError}</span>
            </div>
          )}

          {/* Password Lama */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pw-lama"
              className="text-[13.5px] font-semibold text-text-primary"
            >
              Password Lama <span className="text-danger font-normal">*</span>
            </label>
            <div className="relative">
              <input
                id="pw-lama"
                name="password_lama"
                type={showOldPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={passwordForm.password_lama}
                onChange={(event) => {
                  setPasswordForm((prev) => ({
                    ...prev,
                    password_lama: event.target.value,
                  }));
                  if (pwFieldErrors.password_lama) {
                    setPwFieldErrors((prev) => ({ ...prev, password_lama: '' }));
                  }
                }}
                placeholder="Masukkan password saat ini"
                aria-invalid={Boolean(pwFieldErrors.password_lama)}
                className={`h-[40px] w-full rounded-control border bg-surface pl-3 pr-10 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                  pwFieldErrors.password_lama
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary-ring'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowOldPw((v) => !v)}
                aria-label={showOldPw ? 'Sembunyikan password lama' : 'Lihat password lama'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-text-placeholder hover:text-text-secondary"
              >
                {showOldPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {pwFieldErrors.password_lama && (
              <p role="alert" className="text-[12px] text-danger">
                {pwFieldErrors.password_lama}
              </p>
            )}
          </div>

          {/* Password Baru */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pw-baru"
              className="text-[13.5px] font-semibold text-text-primary"
            >
              Password Baru <span className="text-danger font-normal">*</span>
            </label>
            <div className="relative">
              <input
                id="pw-baru"
                name="password_baru"
                type={showNewPw ? 'text' : 'password'}
                autoComplete="new-password"
                value={passwordForm.password_baru}
                onChange={(event) => {
                  setPasswordForm((prev) => ({
                    ...prev,
                    password_baru: event.target.value,
                  }));
                  if (pwFieldErrors.password_baru) {
                    setPwFieldErrors((prev) => ({ ...prev, password_baru: '' }));
                  }
                }}
                placeholder="Minimal 8 karakter"
                aria-invalid={Boolean(pwFieldErrors.password_baru)}
                className={`h-[40px] w-full rounded-control border bg-surface pl-3 pr-10 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                  pwFieldErrors.password_baru
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary-ring'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                aria-label={showNewPw ? 'Sembunyikan password baru' : 'Lihat password baru'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-text-placeholder hover:text-text-secondary"
              >
                {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {pwFieldErrors.password_baru && (
              <p role="alert" className="text-[12px] text-danger">
                {pwFieldErrors.password_baru}
              </p>
            )}
          </div>

          {/* Konfirmasi Password Baru */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pw-konfirmasi"
              className="text-[13.5px] font-semibold text-text-primary"
            >
              Konfirmasi Password Baru{' '}
              <span className="text-danger font-normal">*</span>
            </label>
            <div className="relative">
              <input
                id="pw-konfirmasi"
                name="password_baru_confirmation"
                type={showConfirmPw ? 'text' : 'password'}
                autoComplete="new-password"
                value={passwordForm.password_baru_confirmation}
                onChange={(event) => {
                  setPasswordForm((prev) => ({
                    ...prev,
                    password_baru_confirmation: event.target.value,
                  }));
                  if (pwFieldErrors.password_baru_confirmation) {
                    setPwFieldErrors((prev) => ({
                      ...prev,
                      password_baru_confirmation: '',
                    }));
                  }
                }}
                placeholder="Ulangi password baru"
                aria-invalid={Boolean(pwFieldErrors.password_baru_confirmation)}
                className={`h-[40px] w-full rounded-control border bg-surface pl-3 pr-10 text-[14px] text-text-primary placeholder:text-text-placeholder focus:outline-none focus:ring-2 ${
                  pwFieldErrors.password_baru_confirmation
                    ? 'border-danger focus:border-danger focus:ring-danger/15'
                    : 'border-border focus:border-primary focus:ring-primary-ring'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                aria-label={
                  showConfirmPw
                    ? 'Sembunyikan konfirmasi password'
                    : 'Lihat konfirmasi password'
                }
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-text-placeholder hover:text-text-secondary"
              >
                {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {pwFieldErrors.password_baru_confirmation && (
              <p
                role="alert"
                data-testid="pw-konfirmasi-error"
                className="text-[12px] text-danger"
              >
                {pwFieldErrors.password_baru_confirmation}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(false)}
              disabled={isSavingPassword}
              className="px-4 py-2 rounded-control border border-border bg-surface text-[13.5px] font-semibold text-text-secondary hover:bg-canvas hover:text-text-primary disabled:opacity-60 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSavingPassword}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-control bg-primary hover:bg-primary-hover text-white text-[13.5px] font-semibold shadow-card disabled:opacity-65 transition-colors"
            >
              {isSavingPassword && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>Simpan Password Baru</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
