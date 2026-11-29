import { ShieldCheck } from 'lucide-react';

interface AdminAccessNoticeProps {
  onSwitchToAdmin: () => void;
}

export function AdminAccessNotice({ onSwitchToAdmin }: AdminAccessNoticeProps) {
  return (
    <div className="border-y border-[#E6E4DD] py-12 text-center space-y-4">
      <ShieldCheck className="mx-auto h-9 w-9 text-[#1D4ED8]" />
      <div className="space-y-1">
        <h2 className="font-display text-base font-bold text-zinc-900">
          Halaman Khusus Pengelola Komunitas
        </h2>
        <p className="text-sm text-zinc-500 max-w-md mx-auto">
          Penambahan kategori dan judul buku baru dikelola oleh Admin agar katalog tetap rapi.
        </p>
      </div>
      <button
        type="button"
        onClick={onSwitchToAdmin}
        className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
      >
        Masuk sebagai Admin Pustaka
      </button>
    </div>
  );
}
