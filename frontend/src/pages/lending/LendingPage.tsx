import { AppState } from '../../types/p2p';
import { LoanTransactionsSection } from '../../components/LoanTransactionsSection';

interface LendingWorkspaceProps {
  state: AppState;
  onCancel: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onRequestExtension: (loanId: string) => void;
  onNavigateCatalog: () => void;
  onQuickSwitchMember: () => void;
}

export function LendingWorkspace({
  state,
  onCancel,
  onConfirmHandover,
  onRequestExtension,
  onNavigateCatalog,
  onQuickSwitchMember,
}: LendingWorkspaceProps) {
  const activeUser = state.users.find((u) => u.id === state.active_user_id);
  const isGuest = !activeUser || activeUser.role === 'guest';

  if (isGuest) {
    return (
      <div
        data-tour="loans-list"
        className="border-y border-[#E6E4DD] py-12 text-center space-y-4"
      >
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-zinc-900">
            Masuk untuk Melihat Peminjamanmu
          </h3>
          <p className="text-sm text-zinc-500">
            Kamu sedang menjelajah sebagai tamu. Masuk ke akun anggota untuk mengajukan dan memantau buku yang kamu pinjam.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onQuickSwitchMember}
            className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            Masuk sebagai Raka Pratama
          </button>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            Jelajahi Katalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <LoanTransactionsSection
      state={state}
      perspective="borrower"
      onCancel={onCancel}
      onConfirmHandover={onConfirmHandover}
      onRequestExtension={onRequestExtension}
      onNavigateCatalog={onNavigateCatalog}
    />
  );
}
