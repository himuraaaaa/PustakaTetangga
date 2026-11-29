import { Check, Trash2 } from 'lucide-react';
import { BookCopy, Book, Category, CopyCondition, CopyStatus, Loan } from '../../types/p2p';
import { BookCover } from '../BookCover';
import { BookImageField } from '../BookImageField';
import { LoanStatusBadge } from '../LoanStatusBadge';

interface Props {
  backendMode?: boolean;
  book?: Book;
  category?: Category;
  copy: BookCopy;
  activeLoan: Loan | undefined;
  condition: CopyCondition;
  setCondition: (value: CopyCondition) => void;
  status: CopyStatus;
  setStatus: (value: CopyStatus) => void;
  effectiveStatus: CopyStatus;
  isStatusLocked: boolean;
  notes: string;
  setNotes: (value: string) => void;
  coverUrl: string | null;
  setCoverUrl: (value: string | null) => void;
  hasAnyLoan: boolean;
  confirmDelete: boolean;
  setConfirmDelete: (value: boolean) => void;
  isDirty: boolean;
  onSubmit: (event: React.FormEvent) => void;
  onRemoveCopy: () => void;
}

const conditions: { value: CopyCondition; label: string; desc: string }[] = [
  { value: 'Baru', label: 'Seperti Baru', desc: 'Mulus, hampir tanpa lipatan atau coretan.' },
  { value: 'Baik', label: 'Baik & Terawat', desc: 'Sudah dibaca namun halaman dan sampul tetap rapi.' },
  { value: 'Cukup', label: 'Cukup', desc: 'Ada bekas pemakaian wajar (lipatan/stabilo ringan).' },
];

export function CopyEditForm(props: Props) {
  const { backendMode = false, book, category, copy, activeLoan, condition, setCondition, status,
    setStatus, effectiveStatus, isStatusLocked, notes, setNotes, coverUrl,
    setCoverUrl, hasAnyLoan, confirmDelete, setConfirmDelete, isDirty,
    onSubmit, onRemoveCopy } = props;
  return (
    <form onSubmit={onSubmit} className="lg:col-span-7 rounded-lg border border-[#E6E4DD] bg-white p-6 space-y-5">
      <div className="flex items-start gap-4 pb-4 border-b border-[#F0EFE9]">
        {book && <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="md" />}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {category && <span className="inline-block rounded border border-[#E6E4DD] bg-[#FAF9F5] px-2 py-0.5 text-[11px] font-medium text-zinc-600">{category.name}</span>}
            {activeLoan ? <LoanStatusBadge status={activeLoan.status} /> : <span className={`text-xs font-semibold ${copy.status === 'available' ? 'text-emerald-700' : 'text-zinc-500'}`}>{copy.status === 'available' ? 'Bisa Dipinjam' : 'Disimpan Sementara'}</span>}
          </div>
          <h2 className="font-display text-lg font-bold text-zinc-900">{book?.title ?? 'Buku'}</h2>
          <p className="text-xs text-zinc-500">{book?.author ?? 'Penulis'}{book?.isbn ? ` · ISBN ${book.isbn}` : ''}</p>
          {book?.synopsis && <p className="text-xs text-zinc-600 leading-relaxed pt-1 whitespace-pre-line">{book.synopsis}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <BookImageField
          value={coverUrl}
          onChange={setCoverUrl}
          title={book?.title ?? 'Buku'}
          readOnly={backendMode}
          catalogNote={backendMode ? 'Sampul katalog bersifat hanya-baca pada koneksi backend.' : undefined}
        />
        {!backendMode && <p className="text-[11px] text-zinc-500">Sampul katalog digunakan bersama semua salinan judul ini dan akan terlihat oleh calon peminjam.</p>}
      </div>
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-zinc-800">Status Ketersediaan di Katalog</span>
        {isStatusLocked ? (
          <div className="rounded-md border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-xs text-zinc-600">Status ketersediaan terkunci selama buku sedang memiliki transaksi pinjaman aktif.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {([{ value: 'available', label: 'Bisa Dipinjam', desc: 'Tampil di katalog dan bisa diajukan pembaca lain.' }, { value: 'unavailable', label: 'Disimpan Sementara', desc: 'Disembunyikan sementara dari pengajuan baru.' }] as { value: CopyStatus; label: string; desc: string }[]).map((option) => (
              <button key={option.value} type="button" onClick={() => setStatus(option.value)} className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${effectiveStatus === option.value ? 'border-[#1D4ED8] bg-blue-50/50' : 'border-[#E6E4DD] bg-white hover:border-zinc-300 hover:bg-[#FAF9F5]'}`}>
                <div className="flex items-center justify-between gap-1"><span className={`text-xs font-semibold ${effectiveStatus === option.value ? 'text-[#1D4ED8]' : 'text-zinc-900'}`}>{option.label}</span>{effectiveStatus === option.value && <Check className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />}</div>
                <p className="mt-1 text-[11px] text-zinc-500 leading-snug">{option.desc}</p>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-zinc-800">Kondisi Buku Saat Ini</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {conditions.map((option) => (
            <button key={option.value} type="button" onClick={() => setCondition(option.value)} className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${condition === option.value ? 'border-[#1D4ED8] bg-blue-50/50' : 'border-[#E6E4DD] bg-white hover:border-zinc-300 hover:bg-[#FAF9F5]'}`}>
              <div className="flex items-center justify-between gap-1"><span className={`text-xs font-semibold ${condition === option.value ? 'text-[#1D4ED8]' : 'text-zinc-900'}`}>{option.label}</span>{condition === option.value && <Check className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />}</div>
              <p className="mt-1 text-[11px] text-zinc-500 leading-snug">{option.desc}</p>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="edit-copy-notes" className="block text-xs font-semibold text-zinc-800">Catatan & Titik Ketemuan</label>
        <textarea id="edit-copy-notes" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Contoh: Bisa ketemuan di Stasiun MRT Dukuh Atas atau area kampus." className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0EFE9]">
        <div>
          {hasAnyLoan ? <p className="text-[11px] text-zinc-400 max-w-xs">Buku ini memiliki riwayat peminjaman sehingga tidak bisa dihapus permanen.</p> : confirmDelete ? (
            <div className="flex items-center gap-2"><span className="text-xs font-medium text-rose-700">Hapus buku ini?</span><button type="button" onClick={onRemoveCopy} className="rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer">Ya, Hapus</button><button type="button" onClick={() => setConfirmDelete(false)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer">Batal</button></div>
          ) : <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"><Trash2 className="h-3.5 w-3.5" /><span>Hapus dari Rak</span></button>}
        </div>
        <button type="submit" disabled={!isDirty} className="rounded-md bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">Simpan Perubahan</button>
      </div>
    </form>
  );
}
