import { FormEvent, useEffect, useState } from 'react';
import { AuthActionButton } from '../../components/auth/AuthActionButton';
import { AuthLoadingNotice } from '../../components/auth/AuthLoadingNotice';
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
  const [errorMessage, setErrorMessage] = useState(initialError);
  const [loadingAction, setLoadingAction] = useState<'password' | 'google' | null>(null);
  const submitting = loadingAction !== null;

  useEffect(() => {
    setErrorMessage(initialError);
  }, [initialError]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setLoadingAction('password');
    try {
      setErrorMessage((await onLogin(email, password)) ?? '');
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
      setErrorMessage((await onGoogleLogin('')) ?? '');
    } finally {
      setLoadingAction(null);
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
      <form onSubmit={handleSubmit} aria-busy={submitting} className="space-y-4">
        <AuthTextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          disabled={submitting}
        />
        <AuthTextField
          id="login-password"
          label="Kata sandi"
          type="password"
          autoComplete="current-password"
          minLength={8}
          value={password}
          onChange={setPassword}
          disabled={submitting}
        />
        {backendMode && (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={onOpenForgotPassword}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline disabled:opacity-50 cursor-pointer"
            >
              Lupa kata sandi?
            </button>
          </>
        )}
        {!backendMode && <p className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] leading-relaxed text-blue-800">
          Prototipe demo: email dipakai untuk memilih akun. Kata sandi belum
          diverifikasi dan tidak disimpan.
        </p>}
        {loadingAction === 'password' && (
          <AuthLoadingNotice
            title="Memeriksa akunmu..."
            description="Kami sedang memverifikasi email dan kata sandi. Mohon tunggu sebentar."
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
          loading={loadingAction === 'password'}
          disabled={submitting}
          loadingLabel="Memeriksa akun..."
        >
          Masuk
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
              loading={loadingAction === 'google'}
              disabled={submitting}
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
