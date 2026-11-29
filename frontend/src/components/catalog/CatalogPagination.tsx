import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogModel } from './catalogTypes';

export function CatalogPagination({ model }: { model: CatalogModel }) {
  if (model.totalPages <= 1) return null;
  return <div className="flex items-center justify-between pt-2 text-xs">
    <p className="text-zinc-500 tabular-nums">Halaman <strong className="text-zinc-900">{model.safePage}</strong> dari{' '}
      <strong className="text-zinc-900">{model.totalPages}</strong> · Total{' '}
      <strong className="text-zinc-900">{model.filteredBooks.length}</strong> buku</p>
    <div className="flex items-center gap-2">
      <button type="button" disabled={model.safePage <= 1} onClick={() => model.setPage((page) => Math.max(1, page - 1))}
        className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
        <ChevronLeft className="h-3.5 w-3.5" /><span>Sebelumnya</span>
      </button>
      <button type="button" disabled={model.safePage >= model.totalPages} onClick={() => model.setPage((page) => Math.min(model.totalPages, page + 1))}
        className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
        <span>Berikutnya</span><ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  </div>;
}
