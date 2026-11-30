import { FormEvent, useEffect, useState } from 'react';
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
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialError) setErrorMessage(initialError);
  }, [initialError]);

  const handleResend = async () => {
    setSubmitting(true);
    setErrorMessage('');
    setNotice('');
    try {
      const error = await onResend();
      setErrorMessage(error ?? '');
      if (!error) setNotice('Tautan verifikasi telah dikirim ulang. Periksa inbox dan folder spam.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setNotice('');
    try {
      setErrorMessage((await onCheckVerified(city)) ?? '');
    } finally {
      setSubmitting(false);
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
      <form onSubmit={handleCheck} className="space-y-4">
        <AuthTextField
          id="verify-city"
          label="Kota"
          type="text"
          autoComplete="address-level2"
          value={city}
          onChange={setCity}
        />
        <p className="text-xs leading-relaxed text-zinc-500">
          Setelah mengklik tautan, tekan tombol di bawah untuk melanjutkan. Data akun lama dengan email yang sama akan tetap terhubung.
        </p>
        {errorMessage && <p role="alert" className="text-xs text-red-700">{errorMessage}</p>}
        {notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Memeriksa...' : 'Saya sudah verifikasi'}
        </button>
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={submitting}
          className="w-full rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer"
        >
          Kirim ulang tautan verifikasi
        </button>
      </form>
    </AuthPageLayout>
  );
}
