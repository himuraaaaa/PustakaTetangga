import { useEffect, useMemo, useState } from 'react';
import { LENDING_CONFIG } from '../../engine/lendingEngine';
import type { AppState, Book, CopyCondition } from '../../types/p2p';
import type { CatalogModel, ConditionFacet, SortOption } from './catalogTypes';

const ITEMS_PER_PAGE = 6;
const CONDITIONS: { value: CopyCondition; label: string }[] = [
  { value: 'Baru', label: 'Seperti Baru' },
  { value: 'Baik', label: 'Baik & Terawat' },
  { value: 'Cukup', label: 'Cukup (Bekas Pakai)' },
];

export function useCatalogModel(
  state: AppState,
  tourOpenDemoBookSignal = 0
): CatalogModel {
  const [introSlide, setIntroSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<CopyCondition[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [durationDays, setDurationDays] = useState<number>(LENDING_CONFIG.DEFAULT_DURATION_DAYS);

  useEffect(() => {
    if (tourOpenDemoBookSignal > 0 && state.books[0]) setSelectedBook(state.books[0]);
  }, [tourOpenDemoBookSignal, state.books]);

  const userById = useMemo(() => new Map(state.users.map((user) => [user.id, user])), [state.users]);
  const cityFacets = useMemo(() => {
    const counts = new Map<string, Set<string>>();
    for (const copy of state.book_copies) {
      const city = userById.get(copy.owner_id)?.city;
      if (!city) continue;
      if (!counts.has(city)) counts.set(city, new Set());
      counts.get(city)!.add(copy.book_id);
    }
    return Array.from(counts, ([city, books]) => ({ city, count: books.size }))
      .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, 'id'));
  }, [state.book_copies, userById]);

  const conditionFacets = useMemo<ConditionFacet[]>(() => CONDITIONS.map((option) => ({
    ...option,
    count: new Set(state.book_copies.filter((copy) => copy.condition === option.value)
      .map((copy) => copy.book_id)).size,
  })), [state.book_copies]);
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of state.books) counts.set(book.category_id, (counts.get(book.category_id) ?? 0) + 1);
    return counts;
  }, [state.books]);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const copyFilters = onlyAvailable || selectedCities.length > 0 || selectedConditions.length > 0;
    const availableCount = (bookId: string) => state.book_copies.filter(
      (copy) => copy.book_id === bookId && copy.status === 'available'
    ).length;
    const books = state.books.filter((book) => {
      if (selectedCategory !== 'all' && book.category_id !== selectedCategory) return false;
      const copies = state.book_copies.filter((copy) => copy.book_id === book.id);
      if (query) {
        const ownerCities = copies.map((copy) => userById.get(copy.owner_id)?.city ?? '').join(' ').toLowerCase();
        if (![book.title, book.author, book.isbn].some((value) => value.toLowerCase().includes(query)) &&
          !ownerCities.includes(query)) return false;
      }
      if (copyFilters && !copies.some((copy) =>
        (!onlyAvailable || copy.status === 'available') &&
        (!selectedCities.length || selectedCities.includes(userById.get(copy.owner_id)?.city ?? '')) &&
        (!selectedConditions.length || selectedConditions.includes(copy.condition))
      )) return false;
      return true;
    });
    return books.sort((bookA, bookB) => {
      if (sortBy === 'most_available') return availableCount(bookB.id) - availableCount(bookA.id);
      if (sortBy === 'title_asc') return bookA.title.localeCompare(bookB.title, 'id');
      if (sortBy === 'title_desc') return bookB.title.localeCompare(bookA.title, 'id');
      return Number(availableCount(bookB.id) > 0) - Number(availableCount(bookA.id) > 0);
    });
  }, [state.books, state.book_copies, userById, searchQuery, selectedCategory,
    onlyAvailable, selectedCities, selectedConditions, sortBy]);

  const toggleCity = (city: string) => {
    setSelectedCities((current) => current.includes(city)
      ? current.filter((value) => value !== city) : [...current, city]);
    setPage(1);
  };
  const toggleCondition = (condition: CopyCondition) => {
    setSelectedConditions((current) => current.includes(condition)
      ? current.filter((value) => value !== condition) : [...current, condition]);
    setPage(1);
  };
  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setOnlyAvailable(false);
    setSelectedCities([]);
    setSelectedConditions([]);
    setSortBy('recommended');
    setPage(1);
  };
  const activeFilterCount = Number(selectedCategory !== 'all') + Number(onlyAvailable) +
    selectedCities.length + selectedConditions.length;
  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const activeUserId = state.active_user_id;

  return {
    introSlide, setIntroSlide, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory,
    onlyAvailable, setOnlyAvailable, selectedCities, toggleCity, selectedConditions, toggleCondition,
    sortBy, setSortBy, mobileFiltersOpen, setMobileFiltersOpen, page, setPage, selectedBook,
    setSelectedBook, durationDays, setDurationDays, cityFacets, conditionFacets, categoryCounts,
    filteredBooks, safePage, totalPages,
    paginatedBooks: filteredBooks.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    activeFilterCount, hasAnyFilterOrSearch: activeFilterCount > 0 || searchQuery.trim().length > 0,
    activeUserId,
    bookCopiesForModal: selectedBook ? state.book_copies.filter((copy) => copy.book_id === selectedBook.id) : [],
    selectedCategoryName: state.categories.find((category) => category.id === selectedCategory)?.name ?? '',
    availableCopiesCount: state.book_copies.filter((copy) => copy.status === 'available').length,
    resetAllFilters, userById,
  };
}
