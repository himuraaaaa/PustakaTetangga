import { useState } from 'react';
import { X } from 'lucide-react';

interface RejectLoanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function RejectLoanModal({
  isOpen,
  onClose,
  onSubmit,
}: RejectLoanModalProps) {
  const [reason, setReason] = useState('');
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(reason);
    setReason('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-zinc-900">Tolak Permintaan Pinjam</h3>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer" aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">Alasan Singkat</label>
            <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Contoh: Maaf, bukunya sedang dibawa ke luar kota." className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-md border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer">Batal</button>
            <button type="submit" className="rounded-md bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer">Kirim</button>
          </div>
        </form>
      </div>
    </div>
  );
}
