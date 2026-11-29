import { FormEvent, useState } from 'react';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { AuthTextField } from '../../components/auth/AuthTextField';

interface LoginPageProps {
  onLogin: (email: string, password: string) => string | null | Promise<string | null>;
  onOpenRegister: () => void;
  onBrowseAsGuest: () => string | null;
  backendMode?: boolean;
}

export function LoginPage({
  onLogin,
  onOpenRegister,
  onBrowseAsGuest,
  backendMode = false,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
