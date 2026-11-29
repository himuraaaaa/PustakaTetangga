import type { AppState } from '../../types/p2p';
import { AdminAccessNotice } from '../../components/admin/AdminAccessNotice';
import { AdminBookForm } from '../../components/admin/AdminBookForm';
import { AdminCategoryPanel } from '../../components/admin/AdminCategoryPanel';
import { AdminLoansTable } from '../../components/admin/AdminLoansTable';

export interface AdminViewProps {
  state: AppState;
  onAddCategory: (name: string) => void;
  onAddBook: (payload: {
    title: string;
    author: string;
    isbn: string;
    category_id: string;
    synopsis: string;
  }) => void;
  onSwitchToAdmin: () => void;
}

export function AdminView({
  state,
  onAddCategory,
  onAddBook,
  onSwitchToAdmin,
}: AdminViewProps) {
  const activeUser = state.users.find((user) => user.id === state.active_user_id);
  if (activeUser?.role !== 'admin') {
    return <AdminAccessNotice onSwitchToAdmin={onSwitchToAdmin} />;
  }
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-6 border-b border-[#E6E4DD]">
        <AdminCategoryPanel
          categories={state.categories}
          books={state.books}
          onAddCategory={onAddCategory}
        />
        <AdminBookForm categories={state.categories} onAddBook={onAddBook} />
      </div>
      <AdminLoansTable state={state} />
    </div>
  );
}
