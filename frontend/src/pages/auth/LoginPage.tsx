import { FormEvent, useEffect, useState } from 'react';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { AuthTextField } from '../../components/auth/AuthTextField';

interface LoginPageProps {
  onLogin: (email: string, password: string) => string | null | Promise<string | null>;
  onGoogleLogin: (city: string) => Promise<string | null>;
  onOpenRegister: () => void;
  onOpenForgotPassword: () => void;
  onBrowseAsGuest: () => string | null;
  initialError?: string;
  backendMode?: boolean;
}

export function LoginPage({
  onLogin,
  onGoogleLogin,
  onOpenRegister,
  onOpenForgotPassword,
  onBrowseAsGuest,
  initialError = '',
  backendMode = false,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [errorMessage, setErrorMessage] = useState(initialError);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setErrorMessage(initialError);
  }, [initialError]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      setErrorMessage((await onLogin(email, password)) ?? '');
    } finally {
      setSubmitting(false);
    }
  };
  const handleBrowseAsGuest = () => {
    setErrorMessage(onBrowseAsGuest() ?? '');
  };
  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      setErrorMessage((await onGoogleLogin(city)) ?? '');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Masuk"
      description="Masuk untuk mengelola rak dan peminjaman bukumu."
      footer={
        <p className="text-center text-xs text-zinc-500">
          Belum punya akun?{' '}
          <button
            type="button"
            onClick={onOpenRegister}
            className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Daftar sekarang
          </button>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthTextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />
        <AuthTextField
          id="login-password"
          label="Kata sandi"
          type="password"
          autoComplete="current-password"
          minLength={8}
          value={password}
          onChange={setPassword}
        />
        {backendMode && (
          <>
            <button
              type="button"
              onClick={onOpenForgotPassword}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Lupa kata sandi?
            </button>
            <AuthTextField
              id="login-google-city"
              label="Kota (untuk akun Google baru)"
              type="text"
              autoComplete="address-level2"
              value={city}
              onChange={setCity}
              required={false}
            />
          </>
        )}
        {!backendMode && <p className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
          Prototipe demo: email dipakai untuk memilih akun. Kata sandi belum
          diverifikasi dan tidak disimpan.
        </p>}
        {errorMessage && (
          <p role="alert" className="text-xs text-red-700">
            {errorMessage}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
        >
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>
        {backendMode && (
          <>
            <div className="flex items-center gap-3 text-[11px] text-zinc-400">
              <span className="h-px flex-1 bg-zinc-200" />
              atau
              <span className="h-px flex-1 bg-zinc-200" />
            </div>
            <button
              type="button"
              onClick={() => void handleGoogleLogin()}
              disabled={submitting}
              className="w-full rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}
            </button>
          </>
        )}
        {!backendMode && <button
          type="button"
          onClick={handleBrowseAsGuest}
          className="w-full rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
        >
          Jelajahi sebagai tamu
        </button>}
      </form>
    </AuthPageLayout>
  );
}
