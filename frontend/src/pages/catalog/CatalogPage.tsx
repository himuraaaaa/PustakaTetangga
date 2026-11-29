import { useRef } from 'react';
import { BookDetail } from '../../components/catalog/BookDetail';
import { CatalogBookGrid } from '../../components/catalog/CatalogBookGrid';
import { CatalogFilterPanel } from '../../components/catalog/CatalogFilterPanel';
import { CatalogHero } from '../../components/catalog/CatalogHero';
import { CatalogPagination } from '../../components/catalog/CatalogPagination';
import { CatalogToolbar } from '../../components/catalog/CatalogToolbar';
import type { CatalogPageProps } from '../../components/catalog/catalogTypes';
import { useCatalogModel } from '../../components/catalog/useCatalogModel';

export function CatalogPage({
  state, onRequestLoan, onJoinWaitlist, onLeaveWaitlist, onNavigateMyCopies,
  onStartTutorial, tourOpenDemoBookSignal = 0,
}: CatalogPageProps) {
  const model = useCatalogModel(state, tourOpenDemoBookSignal);
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);
  const scrollToCatalog = () => catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const openBookDetail = (book: NonNullable<typeof model.selectedBook>) => {
    model.setSelectedBook(book);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (model.selectedBook) return <BookDetail state={state} model={model} book={model.selectedBook}
    onRequestLoan={onRequestLoan} onJoinWaitlist={onJoinWaitlist} onLeaveWaitlist={onLeaveWaitlist} />;

  return <div className="space-y-5">
    <CatalogHero model={model} bookCount={state.books.length} onNavigateMyCopies={onNavigateMyCopies}
      onStartTutorial={onStartTutorial} onScrollToCatalog={scrollToCatalog} />
    <CatalogToolbar state={state} model={model} sectionRef={catalogSectionRef} />
    <div className="flex flex-col lg:flex-row gap-8 items-start">
      <aside className="hidden lg:block w-56 xl:w-60 shrink-0 rounded-md border border-[#E6E4DD] bg-white p-4">
        <CatalogFilterPanel state={state} model={model} />
      </aside>
      <div className="flex-1 min-w-0 w-full space-y-6">
        <CatalogBookGrid state={state} model={model} onOpenBook={openBookDetail} />
        <CatalogPagination model={model} />
      </div>
    </div>
  </div>;
}
