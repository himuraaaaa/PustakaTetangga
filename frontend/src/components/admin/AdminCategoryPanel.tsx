import { FolderPlus } from 'lucide-react';
import { useState } from 'react';
import type { Book, Category } from '../../types/p2p';

interface AdminCategoryPanelProps {
  categories: Category[];
  books: Book[];
  onAddCategory: (name: string) => void;
}

export function AdminCategoryPanel({
  categories,
  books,
  onAddCategory,
}: AdminCategoryPanelProps) {
  const [categoryName, setCategoryName] = useState('');
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!categoryName.trim()) return;
    onAddCategory(categoryName);
    setCategoryName('');
  };
  return (
    <div className="lg:col-span-4 space-y-4">
      <div className="flex items-center gap-2">
        <FolderPlus className="h-4 w-4 text-[#1D4ED8]" />
        <h2 className="font-display text-base font-bold text-zinc-900">
          Kategori Buku ({categories.length})
        </h2>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          required
          value={categoryName}
          onChange={(event) => setCategoryName(event.target.value)}
          placeholder="Nama kategori baru..."
          className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
        >
          Tambah
        </button>
      </form>
      <div className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD]">
        {categories.map((category) => {
          const titleCount = books.filter((book) => book.category_id === category.id).length;
          return (
            <div
              key={category.id}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <span className="font-medium text-zinc-800">{category.name}</span>
              <span className="font-mono text-zinc-400 tabular-nums">{titleCount} judul</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
