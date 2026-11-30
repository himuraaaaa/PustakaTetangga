import { FormEvent, useState } from 'react';
import { AuthActionButton } from '../../components/auth/AuthActionButton';
import { AuthLoadingNotice } from '../../components/auth/AuthLoadingNotice';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { AuthTextField } from '../../components/auth/AuthTextField';
import { DemoRegistration } from '../../features/auth/types';

interface RegisterPageProps {
  onRegister: (registration: DemoRegistration) => string | null | Promise<string | null>;
  onGoogleLogin: (city: string) => Promise<string | null>;
  onOpenLogin: () => void;
  onBrowseAsGuest: () => string | null;
  backendMode?: boolean;
}

export function RegisterPage({
  onRegister,
  onGoogleLogin,
  onOpenLogin,
  onBrowseAsGuest,
  backendMode = false,
}: RegisterPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingAction, setLoadingAction] = useState<'register' | 'google' | null>(null);
  const submitting = loadingAction !== null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== passwordConfirmation) {
      setErrorMessage('Konfirmasi kata sandi belum cocok.');
      return;
    }
    setErrorMessage('');
    setLoadingAction('register');
    try {
      setErrorMessage((await onRegister({ name, email, city, password })) ?? '');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleBrowseAsGuest = () => {
    setErrorMessage(onBrowseAsGuest() ?? '');
  };
  const handleGoogleLogin = async () => {
    setErrorMessage('');
    setLoadingAction('google');
    try {
      setErrorMessage((await onGoogleLogin(city)) ?? '');
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <AuthPageLayout
      title="Buat akun"
      description={backendMode
        ? 'Buat akun dengan email dan verifikasi melalui tautan yang kami kirim.'
        : 'Daftar sebagai anggota untuk meminjam dan berbagi buku.'}
      footer={
        <p className="text-center text-xs text-zinc-500">
          Sudah punya akun?{' '}
          <button
            type="button"
            onClick={onOpenLogin}
            className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Masuk
          </button>
        </p>
      }
    >
      <form onSubmit={handleSubmit} aria-busy={submitting} className="space-y-3.5">
        <AuthTextField
          id="register-name"
          label="Nama lengkap"
          type="text"
          autoComplete="name"
          value={name}
          onChange={setName}
          disabled={submitting}
        />
        <AuthTextField
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          disabled={submitting}
        />
        <AuthTextField
          id="register-city"
          label="Kota (wajib untuk daftar email; boleh dikosongkan untuk Google)"
          type="text"
          autoComplete="address-level2"
          value={city}
          onChange={setCity}
          required={false}
          disabled={submitting}
        />
        <AuthTextField
          id="register-password"
          label="Kata sandi (min. 8 karakter)"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={setPassword}
          disabled={submitting}
        />
        <AuthTextField
          id="register-password-confirmation"
          label="Ulangi kata sandi"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={passwordConfirmation}
          onChange={setPasswordConfirmation}
          disabled={submitting}
        />
        {!backendMode && <p className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
          Prototipe demo: akun disimpan di browser ini. Kata sandi hanya untuk
          pratinjau form, tidak diverifikasi atau disimpan.
        </p>}
        {loadingAction === 'register' && (
          <AuthLoadingNotice
            title="Menyiapkan akunmu..."
            description={backendMode
              ? 'Kami sedang membuat akun dan mengirim tautan verifikasi ke email.'
              : 'Kami sedang menyiapkan akun demo di perangkat ini.'}
          />
        )}
        {loadingAction === 'google' && (
          <AuthLoadingNotice
            title="Menghubungkan ke Google..."
            description="Selesaikan pilihan akun di jendela Google yang terbuka."
          />
        )}
        {errorMessage && (
          <p role="alert" className="text-xs text-red-700">
            {errorMessage}
          </p>
        )}
        <AuthActionButton
          type="submit"
          disabled={submitting}
          loading={loadingAction === 'register'}
          loadingLabel="Menyiapkan akun..."
        >
          {backendMode ? 'Kirim tautan verifikasi' : 'Buat akun demo'}
        </AuthActionButton>
        {backendMode && (
          <>
            <div className="flex items-center gap-3 text-[11px] text-zinc-400">
              <span className="h-px flex-1 bg-zinc-200" />
              atau
              <span className="h-px flex-1 bg-zinc-200" />
            </div>
            <AuthActionButton
              onClick={() => void handleGoogleLogin()}
              disabled={submitting}
              loading={loadingAction === 'google'}
              loadingLabel="Menghubungkan ke Google..."
              variant="secondary"
            >
              Lanjutkan dengan Google
            </AuthActionButton>
          </>
        )}
        {!backendMode && <button
          type="button"
          onClick={handleBrowseAsGuest}
          disabled={submitting}
          className="w-full rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
        >
          Jelajahi sebagai tamu
        </button>}
      </form>
    </AuthPageLayout>
  );
}
