import { ArrowLeft, KeyRound, MapPin } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { User } from '../../types/p2p';

export function ManageAccountView({
  user,
  backendMode,
  hasPasswordProvider,
  onBack,
  onSaveCity,
  onChangePassword,
}: {
  user: User;
  backendMode: boolean;
  hasPasswordProvider: boolean;
  onBack: () => void;
  onSaveCity: (city: string) => Promise<string | null>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
}) {
  const [city, setCity] = useState(user.city);
  const [cityError, setCityError] = useState('');
  const [cityNotice, setCityNotice] = useState('');
  const [savingCity, setSavingCity] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => setCity(user.city), [user.city]);

  const handleSaveCity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingCity(true);
    setCityError('');
    setCityNotice('');
    try {
      const error = await onSaveCity(city);
      setCityError(error ?? '');
      if (!error) setCityNotice('Lokasi berhasil disimpan. Kamu sekarang bisa mengajukan pinjaman.');
    } finally {
      setSavingCity(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordNotice('');
    if (newPassword !== confirmation) {
      setPasswordError('Kata sandi baru dan konfirmasi belum sama.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    setSavingPassword(true);
    try {
      const error = await onChangePassword(currentPassword, newPassword);
      setPasswordError(error ?? '');
      if (!error) {
        setPasswordNotice('Kata sandi berhasil diubah.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmation('');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Profil Saya
      </button>

      <section className="rounded-lg border border-[#E6E4DD] bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[#1D4ED8]" />
          <h2 className="font-display text-lg font-bold text-zinc-900">Lokasi</h2>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-600">
          Isi kota tempat tinggalmu agar pemilik buku tahu area yang nyaman untuk serah-terima.
        </p>
        <form onSubmit={handleSaveCity} className="space-y-3">
          <label htmlFor="account-city" className="block text-xs font-semibold text-zinc-800">
            Kota atau area
          </label>
          <input
            id="account-city"
            type="text"
            autoComplete="address-level2"
            maxLength={120}
            required
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Contoh: Bandung"
            className="w-full max-w-lg rounded-md border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          />
          {cityError && <p role="alert" className="text-sm text-red-700">{cityError}</p>}
          {cityNotice && <p role="status" className="text-sm text-emerald-700">{cityNotice}</p>}
          <button
            type="submit"
            disabled={savingCity}
            className="rounded-md bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {savingCity ? 'Menyimpan...' : 'Simpan lokasi'}
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-[#E6E4DD] bg-white p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#1D4ED8]" />
          <h2 className="font-display text-lg font-bold text-zinc-900">Kata sandi</h2>
        </div>
        <p className="mb-5 text-sm text-zinc-600">Email akun: {user.email}</p>
        {!backendMode ? (
          <p className="rounded-md bg-[#FAF9F5] p-4 text-sm leading-relaxed text-zinc-600">
            Pengaturan kata sandi tersedia setelah akun Firebase digunakan.
          </p>
        ) : !hasPasswordProvider ? (
          <div className="rounded-md bg-[#FAF9F5] p-4 text-sm leading-relaxed text-zinc-600">
            <p>Akun ini menggunakan Google. Kata sandi dikelola langsung melalui akun Google-mu.</p>
            <a
              href="https://myaccount.google.com/security"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex font-semibold text-[#1D4ED8] hover:underline"
            >
              Buka pengaturan keamanan Google
            </a>
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="max-w-lg space-y-3">
            <label htmlFor="account-current-password" className="block text-xs font-semibold text-zinc-800">
              Kata sandi saat ini
            </label>
            <input
              id="account-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
            <label htmlFor="account-new-password" className="block text-xs font-semibold text-zinc-800">
              Kata sandi baru
            </label>
            <input
              id="account-new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
            <label htmlFor="account-password-confirmation" className="block text-xs font-semibold text-zinc-800">
              Ulangi kata sandi baru
            </label>
            <input
              id="account-password-confirmation"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
            {passwordError && <p role="alert" className="text-sm text-red-700">{passwordError}</p>}
            {passwordNotice && <p role="status" className="text-sm text-emerald-700">{passwordNotice}</p>}
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-60"
            >
              {savingPassword ? 'Menyimpan...' : 'Ubah kata sandi'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
