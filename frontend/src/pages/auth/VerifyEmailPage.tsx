import { FormEvent, useEffect, useState } from 'react';
import { AuthActionButton } from '../../components/auth/AuthActionButton';
import { AuthLoadingNotice } from '../../components/auth/AuthLoadingNotice';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { AuthTextField } from '../../components/auth/AuthTextField';

interface VerifyEmailPageProps {
  email: string;
  initialCity: string;
  initialError: string;
  onResend: () => Promise<string | null>;
  onCheckVerified: (city: string) => Promise<string | null>;
  onCancel: () => void;
}

export function VerifyEmailPage({
  email,
  initialCity,
  initialError,
  onResend,
  onCheckVerified,
  onCancel,
}: VerifyEmailPageProps) {
  const [city, setCity] = useState(initialCity);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [loadingAction, setLoadingAction] = useState<'resend' | 'check' | null>(null);
  const submitting = loadingAction !== null;

  useEffect(() => {
    if (initialError) setErrorMessage(initialError);
  }, [initialError]);

  const handleResend = async () => {
    setLoadingAction('resend');
    setErrorMessage('');
    setNotice('');
    try {
      const error = await onResend();
      setErrorMessage(error ?? '');
      if (!error) setNotice('Tautan verifikasi telah dikirim ulang. Periksa inbox dan folder spam.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoadingAction('check');
    setErrorMessage('');
    setNotice('');
    try {
      setErrorMessage((await onCheckVerified(city)) ?? '');
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <AuthPageLayout
      title="Verifikasi email"
      description={`Buka tautan verifikasi yang dikirim ke ${email || 'email kamu'}, lalu kembali ke halaman ini.`}
      footer={
        <p className="text-center text-xs text-zinc-500">
          Bukan akunmu?{' '}
          <button type="button" onClick={onCancel} className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer">
            Keluar dan kembali
          </button>
        </p>
      }
    >
      <form onSubmit={handleCheck} aria-busy={submitting} className="space-y-4">
        <AuthTextField
          id="verify-city"
          label="Kota"
          type="text"
          autoComplete="address-level2"
          value={city}
          onChange={setCity}
          disabled={submitting}
        />
        <p className="text-xs leading-relaxed text-zinc-500">
          Setelah mengklik tautan, tekan tombol di bawah untuk melanjutkan. Data akun lama dengan email yang sama akan tetap terhubung.
        </p>
        {loadingAction === 'check' && (
          <AuthLoadingNotice
            title="Memeriksa verifikasi email..."
            description="Kami sedang mengecek status akunmu. Proses ini hanya sebentar."
          />
        )}
        {loadingAction === 'resend' && (
          <AuthLoadingNotice
            title="Mengirim ulang tautan..."
            description="Tautan verifikasi baru sedang dikirim ke emailmu."
          />
        )}
        {errorMessage && <p role="alert" className="text-xs text-red-700">{errorMessage}</p>}
        {notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
        <AuthActionButton
          type="submit"
          disabled={submitting}
          loading={loadingAction === 'check'}
          loadingLabel="Memeriksa email..."
        >
          Saya sudah verifikasi
        </AuthActionButton>
        <AuthActionButton
          onClick={() => void handleResend()}
          disabled={submitting}
          loading={loadingAction === 'resend'}
          loadingLabel="Mengirim ulang..."
          variant="secondary"
        >
          Kirim ulang tautan verifikasi
        </AuthActionButton>
      </form>
    </AuthPageLayout>
  );
}
