import type { AppState, Book } from '../../types/p2p';
import { BookImageField } from '../BookImageField';

interface AddCopyIdentityFieldsProps {
  state: AppState;
  matchedBook?: Book;
  title: string;
  author: string;
  categoryId: string;
  coverUrl: string | null;
  titleSuggestions: Book[];
  onTitleChange: (value: string) => void;
  onAuthorChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onCoverChange: (value: string | null) => void;
  onSelectSuggestion: (book: Book) => void;
}

export function AddCopyIdentityFields({
  state,
  matchedBook,
  title,
  author,
  categoryId,
  coverUrl,
  titleSuggestions,
  onTitleChange,
  onAuthorChange,
  onCategoryChange,
  onCoverChange,
  onSelectSuggestion,
}: AddCopyIdentityFieldsProps) {
  return (
    <>
      <div className="space-y-2">
        <label htmlFor="add-copy-title" className="block text-xs font-semibold text-zinc-800">
          Judul Buku
        </label>
        <input
          id="add-copy-title"
          type="text"
          required
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Contoh: Bumi Manusia, Laskar Pelangi, atau Filosofi Teras"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
        />
        {titleSuggestions.length > 0 && (
          <div className="rounded-md border border-[#E6E4DD] bg-[#FAF9F5] p-2.5 space-y-1.5">
            <p className="text-[11px] font-medium text-zinc-500">
              Sudah ada di katalog — klik jika judulnya sama:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {titleSuggestions.map((suggestedBook) => (
                <button
                  key={suggestedBook.id}
                  type="button"
                  onClick={() => onSelectSuggestion(suggestedBook)}
                  className="rounded-md border border-[#E6E4DD] bg-white px-2.5 py-1 text-xs text-zinc-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <span className="font-semibold">{suggestedBook.title}</span>
                  <span className="text-zinc-400"> · {suggestedBook.author}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="add-copy-author" className="block text-xs font-semibold text-zinc-800">
            Penulis
          </label>
          <input
            id="add-copy-author"
            type="text"
            required
            value={author}
            onChange={(event) => onAuthorChange(event.target.value)}
            placeholder="Nama penulis buku"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="add-copy-category" className="block text-xs font-semibold text-zinc-800">
            Kategori
          </label>
          <select
            id="add-copy-category"
            value={matchedBook?.category_id ?? categoryId}
            onChange={(event) => onCategoryChange(event.target.value)}
            disabled={Boolean(matchedBook)}
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-500"
          >
            {state.categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
      </div>

      <BookImageField
        value={coverUrl}
        onChange={onCoverChange}
        title={title.trim() || 'Judul Buku Baru'}
        required={!coverUrl}
        catalogNote={matchedBook?.cover_url
          ? 'Mengganti sampul akan memperbarui tampilan semua salinan judul ini di katalog.'
          : undefined}
      />
    </>
  );
}
