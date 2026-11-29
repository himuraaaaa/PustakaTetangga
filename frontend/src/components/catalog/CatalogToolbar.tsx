import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { RefObject } from 'react';
import type { AppState } from '../../types/p2p';
import { CatalogActiveFilters } from './CatalogActiveFilters';
import { CatalogFilterPanel } from './CatalogFilterPanel';
import type { CatalogModel, SortOption } from './catalogTypes';

export function CatalogToolbar({ state, model, sectionRef }: {
  state: AppState; model: CatalogModel; sectionRef: RefObject<HTMLDivElement | null>;
}) {
  return <div ref={sectionRef} data-tour="catalog-filters" className="space-y-3 border-b border-[#E6E4DD] pb-4 pt-1">
    <div className="flex flex-col md:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input type="search" value={model.searchQuery} onChange={(event) => {
          model.setSearchQuery(event.target.value); model.setPage(1);
        }} placeholder="Cari judul buku, penulis, kota pemilik, atau ISBN..."
          className="w-full rounded-md border border-zinc-300 bg-white pl-9 pr-9 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none" />
        {model.searchQuery && <button type="button" onClick={() => {
          model.setSearchQuery(''); model.setPage(1);
        }} aria-label="Hapus pencarian"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 cursor-pointer">
          <X className="h-3.5 w-3.5" />
        </button>}
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <button type="button" onClick={() => model.setMobileFiltersOpen((open) => !open)}
          className={`lg:hidden inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${model.mobileFiltersOpen || model.activeFilterCount > 0 ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]' : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'}`}>
          <SlidersHorizontal className="h-3.5 w-3.5" /><span>Filter</span>
          {model.activeFilterCount > 0 && <span className="font-mono tabular-nums">({model.activeFilterCount})</span>}
        </button>
        <div className="flex items-center gap-2 flex-1 md:flex-initial">
          <label htmlFor="catalog-sort" className="text-xs font-medium text-zinc-500 whitespace-nowrap">Urutkan:</label>
          <select id="catalog-sort" value={model.sortBy} onChange={(event) => {
            model.setSortBy(event.target.value as SortOption); model.setPage(1);
          }} className="w-full md:w-auto rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-[#1D4ED8] focus:outline-none cursor-pointer">
            <option value="recommended">Pilihan Utama</option>
            <option value="most_available">Paling Banyak Tersedia</option>
            <option value="title_asc">Judul A – Z</option>
            <option value="title_desc">Judul Z – A</option>
          </select>
        </div>
      </div>
    </div>
    <CatalogActiveFilters model={model} totalBooks={state.books.length} />
    {model.mobileFiltersOpen && <div className="lg:hidden rounded-md border border-[#E6E4DD] bg-white p-4 mt-2">
      <CatalogFilterPanel state={state} model={model} />
    </div>}
  </div>;
}
