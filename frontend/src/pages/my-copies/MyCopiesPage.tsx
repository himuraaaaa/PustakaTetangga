import { useState } from 'react';
import { LoanDetailView, RejectLoanModal } from '../../components/LoanTransactionsSection';
import { MyCopiesDashboard } from '../../components/my-copies/MyCopiesDashboard';
import { ShelfFilter, useMyCopiesData } from '../../components/my-copies/useMyCopiesData';
import { AppState, CopyCondition, CopyStatus } from '../../types/p2p';
import { CopyDetailPage } from '../copy-detail/CopyDetailPage';

export interface MyCopiesPageProps {
  state: AppState;
  backendMode?: boolean;
  onNavigateAddCopy: () => void;
  onUpdateCopy: (copyId: string, updates: {
    condition?: CopyCondition;
    status?: CopyStatus;
    notes?: string;
    coverUrl?: string | null;
  }) => void;
  onRemoveCopy: (copyId: string) => void;
  onApprove: (loanId: string) => void;
  onReject: (loanId: string, reason: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
  onQuickSwitchMember: () => void;
}

export function MyCopiesPage(props: MyCopiesPageProps) {
  const { state, backendMode = false, onNavigateAddCopy, onUpdateCopy, onRemoveCopy, onApprove,
    onReject, onConfirmHandover, onResolveExtension, onReturn,
    onQuickSwitchMember } = props;
  const [shelfFilter, setShelfFilter] = useState<ShelfFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCopyId, setSelectedCopyId] = useState<string | null>(null);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const { myCopies, counts, filteredCopies, filteredHistoryLoans,
    selectedCopy, selectedLoan } = useMyCopiesData(
      state, shelfFilter, searchQuery, selectedCopyId, selectedLoanId
    );
  const openCopyDetail = (copyId: string) => {
    setSelectedCopyId(copyId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openLoanDetail = (loanId: string) => {
    setSelectedLoanId(loanId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const rejectModal = <RejectLoanModal
    isOpen={rejectTargetId !== null}
    onClose={() => setRejectTargetId(null)}
    onSubmit={(reason) => {
      if (rejectTargetId) onReject(rejectTargetId, reason);
      setRejectTargetId(null);
    }}
  />;
  const activeUser = state.users.find((user) => user.id === state.active_user_id);
  if (!activeUser || activeUser.role === 'guest') return (
    <div data-tour="my-copies-form" className="border-y border-[#E6E4DD] py-12 text-center space-y-4">
      <div className="space-y-1">
        <h3 className="font-display text-base font-bold text-zinc-900">Masuk untuk Membagikan Bukumu</h3>
        <p className="text-sm text-zinc-500">Kamu sedang menjelajah sebagai tamu. Masuk ke akun anggota untuk mendaftarkan koleksi buku pribadimu dan mengelola permintaan pinjam.</p>
      </div>
      <button type="button" onClick={onQuickSwitchMember} className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer">Masuk sebagai Raka Pratama</button>
    </div>
  );
  if (selectedLoan) return <>
    <LoanDetailView state={state} loan={selectedLoan} perspective="owner"
      backLabel={selectedCopy ? 'Kembali ke Kelola Buku' : 'Kembali ke Rak Buku Saya'}
      onBack={() => setSelectedLoanId(null)} onConfirmHandover={onConfirmHandover}
      onApprove={onApprove} onOpenReject={setRejectTargetId}
      onResolveExtension={onResolveExtension} onReturn={onReturn} />
    {rejectModal}
  </>;
  if (selectedCopy) return <>
    <CopyDetailPage key={selectedCopy.id} state={state} copy={selectedCopy} backendMode={backendMode}
      onBack={() => setSelectedCopyId(null)} onSaveCopy={onUpdateCopy}
      onRemoveCopy={(copyId) => { onRemoveCopy(copyId); setSelectedCopyId(null); }}
      onOpenLoanDetail={openLoanDetail} onApprove={onApprove}
      onOpenReject={setRejectTargetId} onConfirmHandover={onConfirmHandover}
      onResolveExtension={onResolveExtension} onReturn={onReturn} />
    {rejectModal}
  </>;
  return <>
    <MyCopiesDashboard state={state} myCopyCount={myCopies.length} counts={counts}
      shelfFilter={shelfFilter} setShelfFilter={setShelfFilter}
      searchQuery={searchQuery} setSearchQuery={setSearchQuery}
      filteredCopies={filteredCopies} filteredHistoryLoans={filteredHistoryLoans}
      onNavigateAddCopy={onNavigateAddCopy} onOpenCopyDetail={openCopyDetail}
      onOpenLoanDetail={openLoanDetail} onUpdateCopy={onUpdateCopy}
      onApprove={onApprove} onOpenReject={setRejectTargetId}
      onConfirmHandover={onConfirmHandover} onResolveExtension={onResolveExtension}
      onReturn={onReturn} />
    {rejectModal}
  </>;
}
