import { BookPlus } from 'lucide-react';
import { useState } from 'react';
import type { Category } from '../../types/p2p';

interface AdminBookFormProps {
  categories: Category[];
  onAddBook: (payload: {
    title: string;
    author: string;
    isbn: string;
    category_id: string;
    synopsis: string;
  }) => void;
}

export function AdminBookForm({ categories, onAddBook }: AdminBookFormProps) {
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookIsbn, setBookIsbn] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [bookSynopsis, setBookSynopsis] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!bookTitle.trim() || !bookAuthor.trim()) return;
    onAddBook({
      title: bookTitle,
      author: bookAuthor,
      isbn: bookIsbn,
      category_id: categoryId,
      synopsis: bookSynopsis,
    });
    setBookTitle('');
    setBookAuthor('');
    setBookIsbn('');
    setBookSynopsis('');
  };

  return (
    <div className="lg:col-span-8 rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] p-5 space-y-4">
      <div className="flex items-center gap-2">
        <BookPlus className="h-4 w-4 text-[#1D4ED8]" />
        <h2 className="font-display text-base font-bold text-zinc-900">
          Tambah Judul Buku Baru ke Katalog
        </h2>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">Judul Buku</label>
          <input
            type="text"
            required
            value={bookTitle}
            onChange={(event) => setBookTitle(event.target.value)}
            placeholder="Contoh: Bumi Manusia"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">Penulis</label>
          <input
            type="text"
            required
            value={bookAuthor}
            onChange={(event) => setBookAuthor(event.target.value)}
            placeholder="Nama penulis"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">ISBN (opsional)</label>
          <input
            type="text"
            value={bookIsbn}
            onChange={(event) => setBookIsbn(event.target.value)}
            placeholder="978-602-..."
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">Kategori</label>
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-zinc-700 mb-1">Ringkasan Buku</label>
          <textarea
            rows={2}
            value={bookSynopsis}
            onChange={(event) => setBookSynopsis(event.target.value)}
            placeholder="Ceritakan secara singkat isi buku ini..."
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <button
            type="submit"
            className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Tambahkan ke Katalog
          </button>
        </div>
      </form>
    </div>
  );
}
