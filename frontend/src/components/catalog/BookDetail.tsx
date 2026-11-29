import { ArrowLeft } from 'lucide-react';
import { getActiveLoanForCopy } from '../../engine/lendingEngine';
import type { AppState, Book } from '../../types/p2p';
import { BookCover } from '../BookCover';
import type { CatalogModel } from './catalogTypes';
import { BookOwnerRow } from './BookOwnerRow';

export function BookDetail({ state, model, book, onRequestLoan, onJoinWaitlist, onLeaveWaitlist }: {
  state: AppState; model: CatalogModel; book: Book;
  onRequestLoan: (copyId: string, durationDays: number) => void;
  onJoinWaitlist: (copyId: string) => void; onLeaveWaitlist: (copyId: string) => void;
}) {
  const category = state.categories.find((item) => item.id === book.category_id);
  const availableHere = model.bookCopiesForModal.filter((copy) =>
    copy.status === 'available' && !getActiveLoanForCopy(state, copy.id)).length;
  return <div className="space-y-5">
    <button type="button" onClick={() => model.setSelectedBook(null)}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-[#FAF9F5] hover:text-zinc-900 transition-colors cursor-pointer">
      <ArrowLeft className="h-3.5 w-3.5" /><span>Kembali ke Katalog</span>
    </button>
    <section className="rounded-lg border border-[#E6E4DD] bg-white p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row items-start gap-6">
        <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="lg" />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">{category?.name ?? 'Umum'}</span>
            <span aria-hidden="true">·</span><span className="tabular-nums">ISBN {book.isbn}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold tabular-nums ${availableHere > 0 ? 'text-emerald-700' : 'text-[#E85D2A]'}`}>
              {availableHere > 0 ? `${availableHere} tersedia` : 'Sedang dipinjam'}
            </span>
          </div>
          <div><h2 className="font-display text-xl sm:text-2xl font-extrabold text-zinc-900 leading-snug">{book.title}</h2>
            <p className="mt-0.5 text-sm font-medium text-zinc-600">{book.author}</p></div>
          <p className="text-sm text-zinc-600 leading-relaxed max-w-2xl">{book.synopsis}</p>
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F0EFE9]">
            <span className="text-xs font-medium text-zinc-600">Lama pinjam:</span>
            <div className="flex items-center gap-2">{[7, 14, 21].map((days) =>
              <button key={days} type="button" onClick={() => model.setDurationDays(days)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums cursor-pointer transition-colors ${model.durationDays === days ? 'bg-[#1D4ED8] text-white' : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'}`}>
                {days} hari
              </button>)}</div>
          </div>
        </div>
      </div>
    </section>
    <section className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden">
      <div className="border-b border-[#E6E4DD] bg-[#FAF9F5] px-5 py-3 flex items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-zinc-900">Pemilik Buku ({model.bookCopiesForModal.length})</h3>
        <span className="text-xs text-zinc-500">Pilih pemilik terdekat untuk ajukan pinjam</span>
      </div>
      {model.bookCopiesForModal.length === 0
        ? <div className="p-6 text-sm text-zinc-500">Belum ada pembaca yang membagikan buku ini.</div>
        : <div className="divide-y divide-[#F0EFE9]">
          {model.bookCopiesForModal.map((copy) => <BookOwnerRow key={copy.id} state={state} copy={copy}
            activeUserId={model.activeUserId} durationDays={model.durationDays}
            onRequestLoan={onRequestLoan} onJoinWaitlist={onJoinWaitlist}
            onLeaveWaitlist={onLeaveWaitlist} onClose={() => model.setSelectedBook(null)} />)}
        </div>}
    </section>
  </div>;
}
