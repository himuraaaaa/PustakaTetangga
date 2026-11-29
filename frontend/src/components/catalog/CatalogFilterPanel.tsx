import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { AppState } from '../../types/p2p';
import type { CatalogModel } from './catalogTypes';

export function CatalogFilterPanel({ state, model }: { state: AppState; model: CatalogModel }) {
  const { activeFilterCount, hasAnyFilterOrSearch, resetAllFilters } = model;
  return <div className="space-y-5">
    <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-3">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-zinc-700" />
        <h2 className="font-display text-sm font-bold text-zinc-900">Filter</h2>
        {activeFilterCount > 0 && <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">({activeFilterCount})</span>}
      </div>
      {hasAnyFilterOrSearch && <button type="button" onClick={resetAllFilters}
        className="inline-flex items-center gap-1 text-xs font-medium text-[#E85D2A] hover:underline cursor-pointer">
        <RotateCcw className="h-3 w-3" /><span>Reset</span>
      </button>}
    </div>
    <div className="space-y-2 border-b border-[#E6E4DD] pb-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Kategori</h3>
      <div className="space-y-1">
        <button type="button" onClick={() => { model.setSelectedCategory('all'); model.setPage(1); }}
          className={`w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${model.selectedCategory === 'all' ? 'bg-[#FAF9F5] border border-[#E6E4DD] font-semibold text-zinc-900' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 border border-transparent'}`}>
          <span className="truncate">Semua Kategori</span>
          <span className="font-mono text-[11px] text-zinc-400 tabular-nums">{state.books.length}</span>
        </button>
        {state.categories.map((category) => {
          const active = model.selectedCategory === category.id;
          return <button key={category.id} type="button" onClick={() => { model.setSelectedCategory(category.id); model.setPage(1); }}
            className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${active ? 'bg-[#FAF9F5] border border-[#E6E4DD] font-semibold text-[#1D4ED8]' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 border border-transparent'}`}>
            <span className="truncate text-left">{category.name}</span>
            <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">{model.categoryCounts.get(category.id) ?? 0}</span>
          </button>;
        })}
      </div>
    </div>
    <div className="space-y-2.5 border-b border-[#E6E4DD] pb-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ketersediaan</h3>
      <label className="flex items-center gap-2.5 text-xs text-zinc-700 cursor-pointer select-none">
        <input type="checkbox" checked={model.onlyAvailable} onChange={(event) => {
          model.setOnlyAvailable(event.target.checked); model.setPage(1);
        }} className="h-3.5 w-3.5 rounded border-zinc-300 text-[#1D4ED8] focus:ring-[#1D4ED8]" />
        <span>Siap dipinjam sekarang</span>
      </label>
    </div>
    <div className="space-y-2.5 border-b border-[#E6E4DD] pb-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Lokasi Pemilik</h3>
      <div className="space-y-2">
        {model.cityFacets.map(({ city, count }) => <label key={city}
          className="flex items-center justify-between gap-2 text-xs text-zinc-700 cursor-pointer select-none">
          <span className="flex items-center gap-2.5 min-w-0">
            <input type="checkbox" checked={model.selectedCities.includes(city)} onChange={() => model.toggleCity(city)}
              className="h-3.5 w-3.5 rounded border-zinc-300 text-[#1D4ED8] focus:ring-[#1D4ED8] shrink-0" />
            <span className="truncate">{city}</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">{count}</span>
        </label>)}
      </div>
    </div>
    <div className="space-y-2.5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Kondisi Buku</h3>
      <div className="space-y-2">
        {model.conditionFacets.map(({ value, label, count }) => <label key={value}
          className="flex items-center justify-between gap-2 text-xs text-zinc-700 cursor-pointer select-none">
          <span className="flex items-center gap-2.5 min-w-0">
            <input type="checkbox" checked={model.selectedConditions.includes(value)} onChange={() => model.toggleCondition(value)}
              className="h-3.5 w-3.5 rounded border-zinc-300 text-[#1D4ED8] focus:ring-[#1D4ED8] shrink-0" />
            <span className="truncate">{label}</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">{count}</span>
        </label>)}
      </div>
    </div>
  </div>;
}
