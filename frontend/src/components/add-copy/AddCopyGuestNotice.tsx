import { ArrowLeft } from 'lucide-react';

interface AddCopyGuestNoticeProps {
  onBack: () => void;
  onQuickSwitchMember: () => void;
}

export function AddCopyGuestNotice({
  onBack,
  onQuickSwitchMember,
}: AddCopyGuestNoticeProps) {
  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-[#FAF9F5] hover:text-zinc-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Rak Buku Saya</span>
      </button>
      <div className="border-y border-[#E6E4DD] py-12 text-center space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-zinc-900">
            Masuk untuk Menambah Koleksi
          </h3>
          <p className="text-sm text-zinc-500">
            Kamu sedang menjelajah sebagai tamu. Masuk ke akun anggota untuk mendaftarkan buku ke rakmu.
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickSwitchMember}
          className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
        >
          Masuk sebagai Raka Pratama
        </button>
      </div>
    </div>
  );
}
