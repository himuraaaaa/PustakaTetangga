import { BookOpenCheck, BookPlus } from 'lucide-react';

interface Props {
  isShelfEmpty: boolean;
  hasFilters: boolean;
  onNavigateAddCopy: () => void;
  onClearFilters: () => void;
}

export function EmptyShelfState({ isShelfEmpty, hasFilters, onNavigateAddCopy, onClearFilters }: Props) {
  return <div className="rounded-lg border border-[#E6E4DD] bg-white py-12 px-6 text-center space-y-3">
    <BookOpenCheck className="mx-auto h-8 w-8 text-zinc-300" />
    <p className="font-display text-sm font-bold text-zinc-900">{isShelfEmpty ? 'Rak bukumu masih kosong' : 'Tidak ada buku di filter ini'}</p>
    <p className="text-xs text-zinc-500">{isShelfEmpty ? 'Tambahkan buku dari koleksi pribadimu agar pembaca lain bisa meminjamnya.' : 'Coba pilih filter lain atau bersihkan kata kunci pencarian.'}</p>
    {isShelfEmpty ? <button type="button" onClick={onNavigateAddCopy} className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"><BookPlus className="h-3.5 w-3.5" /><span>Tambah Koleksi</span></button> : hasFilters && <button type="button" onClick={onClearFilters} className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer">Tampilkan Semua Buku</button>}
  </div>;
}
