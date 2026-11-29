import { AppState, CopyStatus, Loan } from '../../types/p2p';
import { EmptyShelfState } from './EmptyShelfState';
import { MyCopiesToolbar } from './MyCopiesToolbar';
import { OwnedCopiesList } from './OwnedCopiesList';
import { OwnerHistoryList } from './OwnerHistoryList';
import { CopyWithLoan, ShelfFilter } from './useMyCopiesData';

interface Props {
  state: AppState;
  myCopyCount: number;
  counts: Record<ShelfFilter, number>;
  shelfFilter: ShelfFilter;
  setShelfFilter: (filter: ShelfFilter) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredCopies: CopyWithLoan[];
  filteredHistoryLoans: Loan[];
  onNavigateAddCopy: () => void;
  onOpenCopyDetail: (copyId: string) => void;
  onOpenLoanDetail: (loanId: string) => void;
  onUpdateCopy: (copyId: string, updates: { status?: CopyStatus }) => void;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function MyCopiesDashboard(props: Props) {
  const { state, myCopyCount, counts, shelfFilter, setShelfFilter, searchQuery,
    setSearchQuery, filteredCopies, filteredHistoryLoans, onNavigateAddCopy,
    onOpenCopyDetail, onOpenLoanDetail, onUpdateCopy, onApprove, onOpenReject,
    onConfirmHandover, onResolveExtension, onReturn } = props;
  return <div className="space-y-4">
    <MyCopiesToolbar totalCopies={myCopyCount} counts={counts} shelfFilter={shelfFilter} setShelfFilter={setShelfFilter} searchQuery={searchQuery} setSearchQuery={setSearchQuery} onNavigateAddCopy={onNavigateAddCopy} />
    {shelfFilter === 'history' ? <OwnerHistoryList state={state} loans={filteredHistoryLoans} searchQuery={searchQuery} onOpenLoanDetail={onOpenLoanDetail} /> :
      filteredCopies.length === 0 ? <EmptyShelfState isShelfEmpty={myCopyCount === 0} hasFilters={shelfFilter !== 'all' || Boolean(searchQuery)} onNavigateAddCopy={onNavigateAddCopy} onClearFilters={() => { setShelfFilter('all'); setSearchQuery(''); }} /> :
        <OwnedCopiesList state={state} copies={filteredCopies} onOpenCopyDetail={onOpenCopyDetail} onOpenLoanDetail={onOpenLoanDetail} onUpdateCopy={onUpdateCopy} onApprove={onApprove} onOpenReject={onOpenReject} onConfirmHandover={onConfirmHandover} onResolveExtension={onResolveExtension} onReturn={onReturn} />}
  </div>;
}
