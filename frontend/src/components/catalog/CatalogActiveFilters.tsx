import { X } from 'lucide-react';
import type { CatalogModel } from './catalogTypes';

export function CatalogActiveFilters({ model, totalBooks }: { model: CatalogModel; totalBooks: number }) {
  const tagClass = 'inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:border-zinc-400 cursor-pointer';
  return <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
    <p className="text-zinc-500 tabular-nums">
      Menampilkan <strong className="text-zinc-900">{model.filteredBooks.length}</strong>{' '}
      dari <strong className="text-zinc-900">{totalBooks}</strong> judul buku
    </p>
    {model.hasAnyFilterOrSearch && <div className="flex flex-wrap items-center gap-2">
      {model.selectedCategory !== 'all' && <button type="button" onClick={() => {
        model.setSelectedCategory('all'); model.setPage(1);
      }} className={tagClass}><span>Kategori: {model.selectedCategoryName}</span><X className="h-3 w-3 text-zinc-500" /></button>}
      {model.onlyAvailable && <button type="button" onClick={() => {
        model.setOnlyAvailable(false); model.setPage(1);
      }} className={tagClass}><span>Siap dipinjam</span><X className="h-3 w-3 text-zinc-500" /></button>}
      {model.selectedCities.map((city) => <button key={city} type="button" onClick={() => model.toggleCity(city)}
        className={tagClass}><span>Kota: {city}</span><X className="h-3 w-3 text-zinc-500" /></button>)}
      {model.selectedConditions.map((condition) => <button key={condition} type="button" onClick={() => model.toggleCondition(condition)}
        className={tagClass}><span>Kondisi: {condition}</span><X className="h-3 w-3 text-zinc-500" /></button>)}
      <button type="button" onClick={model.resetAllFilters}
        className="text-[11px] font-semibold text-[#E85D2A] hover:underline px-1 cursor-pointer">Reset semua</button>
    </div>}
  </div>;
}
