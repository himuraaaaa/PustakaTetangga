import { FormEvent, useState } from 'react';
import { AuthActionButton } from '../../components/auth/AuthActionButton';
import { AuthLoadingNotice } from '../../components/auth/AuthLoadingNotice';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { AuthTextField } from '../../components/auth/AuthTextField';

interface ForgotPasswordPageProps {
  onSendReset: (email: string) => Promise<string | null>;
  onBack: () => void;
}

export function ForgotPasswordPage({ onSendReset, onBack }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    try {
      const error = await onSendReset(email);
      setErrorMessage(error ?? '');
      setSent(!error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Atur ulang kata sandi"
      description="Kami akan mengirim tautan reset ke email jika akun tersedia."
      footer={
        <p className="text-center text-xs text-zinc-500">
          Ingat kata sandinya?{' '}
          <button type="button" onClick={onBack} className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer">
            Kembali masuk
          </button>
        </p>
      }
    >
      <form onSubmit={handleSubmit} aria-busy={submitting} className="space-y-4">
        <AuthTextField
          id="reset-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          disabled={submitting}
        />
        <p className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-800">
          Reset menggunakan tautan aman dari Firebase, bukan kode OTP.
        </p>
        {submitting && (
          <AuthLoadingNotice
            title="Mengirim tautan reset..."
            description="Kami sedang memproses permintaanmu. Tunggu sebentar, ya."
          />
        )}
        {errorMessage && <p role="alert" className="text-xs text-red-700">{errorMessage}</p>}
        {sent && (
          <p role="status" className="text-xs text-emerald-700">
            Jika email terdaftar, tautan reset akan segera dikirim. Periksa juga folder spam.
          </p>
        )}
        <AuthActionButton
          type="submit"
          loading={submitting}
          loadingLabel="Mengirim tautan..."
        >
          Kirim tautan reset
        </AuthActionButton>
      </form>
    </AuthPageLayout>
  );
}
