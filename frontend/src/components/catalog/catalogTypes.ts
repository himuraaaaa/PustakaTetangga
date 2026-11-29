import type { AppState, Book, CopyCondition } from '../../types/p2p';

export interface CatalogPageProps {
  state: AppState;
  onRequestLoan: (copyId: string, durationDays: number) => void;
  onJoinWaitlist: (copyId: string) => void;
  onLeaveWaitlist: (copyId: string) => void;
  onNavigateMyCopies?: () => void;
  onStartTutorial?: () => void;
  tourOpenDemoBookSignal?: number;
}

export type SortOption = 'recommended' | 'most_available' | 'title_asc' | 'title_desc';
export interface Facet { city: string; count: number }
export interface ConditionFacet { value: CopyCondition; label: string; count: number }

export interface CatalogModel {
  introSlide: number;
  setIntroSlide: (slide: number | ((current: number) => number)) => void;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
  onlyAvailable: boolean;
  setOnlyAvailable: (value: boolean) => void;
  selectedCities: string[];
  toggleCity: (city: string) => void;
  selectedConditions: CopyCondition[];
  toggleCondition: (condition: CopyCondition) => void;
  sortBy: SortOption;
  setSortBy: (value: SortOption) => void;
  mobileFiltersOpen: boolean;
  setMobileFiltersOpen: (value: boolean | ((current: boolean) => boolean)) => void;
  page: number;
  setPage: (value: number | ((current: number) => number)) => void;
  selectedBook: Book | null;
  setSelectedBook: (book: Book | null) => void;
  durationDays: number;
  setDurationDays: (days: number) => void;
  cityFacets: Facet[];
  conditionFacets: ConditionFacet[];
  categoryCounts: Map<string, number>;
  filteredBooks: Book[];
  safePage: number;
  totalPages: number;
  paginatedBooks: Book[];
  activeFilterCount: number;
  hasAnyFilterOrSearch: boolean;
  activeUserId?: string;
  bookCopiesForModal: AppState['book_copies'];
  selectedCategoryName: string;
  availableCopiesCount: number;
  resetAllFilters: () => void;
  userById: Map<string, AppState['users'][number]>;
}
