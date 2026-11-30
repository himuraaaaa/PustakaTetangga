import { MapPin, X } from 'lucide-react';

export function LocationRequiredDialog({
  onClose,
  onOpenAccount,
}: {
  onClose: () => void;
  onOpenAccount: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-zinc-950/45 px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-required-title"
        className="w-full max-w-md rounded-xl border border-[#E6E4DD] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#1D4ED8]">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="space-y-2">
              <h2 id="location-required-title" className="font-display text-lg font-bold text-zinc-900">
                Isi lokasi dulu
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600">
                Lokasi membantu pemilik buku menentukan tempat serah-terima. Lengkapi kota di pengaturan akun sebelum mengajukan pinjaman.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Nanti
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="rounded-md bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Lengkapi lokasi
          </button>
        </div>
      </section>
    </div>
  );
}
