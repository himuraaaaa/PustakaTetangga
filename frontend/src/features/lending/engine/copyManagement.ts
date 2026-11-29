import {
  ActionResult,
  AppState,
  BookCopy,
  CopyCondition,
  CopyStatus,
} from '../../../types/p2p';
import { getActiveLoanForCopy, getBookTitleForCopy, uid } from './utils';

export function registerBookCopy(
  state: AppState,
  ownerId: string,
  bookId: string,
  condition: CopyCondition,
  notes: string
): ActionResult {
  const owner = state.users.find((u) => u.id === ownerId);
  if (!owner || owner.role === 'guest') {
    return { ok: false, state, message: 'Hanya Member atau Admin yang dapat mendaftarkan eksemplar.' };
  }
  const book = state.books.find((b) => b.id === bookId);
  if (!book) return { ok: false, state, message: 'Judul buku tidak ditemukan di katalog.' };

  const newCopy: BookCopy = {
    id: uid('copy'),
    book_id: bookId,
    owner_id: ownerId,
    holder_id: ownerId,
    condition,
    status: 'available',
    notes: notes.trim() || undefined,
  };

  return {
    ok: true,
    message: `Eksemplar "${book.title}" berhasil didaftarkan ke komunitas.`,
    state: {
      ...state,
      book_copies: [newCopy, ...state.book_copies],
    },
  };
}

export function updateCopyDetails(
  state: AppState,
  actorId: string,
  copyId: string,
  updates: {
    condition?: CopyCondition;
    status?: CopyStatus;
    notes?: string;
    coverUrl?: string | null;
  }
): ActionResult {
  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) return { ok: false, state, message: 'Eksemplar tidak ditemukan.' };
  if (copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik eksemplar yang dapat mengubah status.' };
  }

  const activeLoan = getActiveLoanForCopy(state, copyId);
  if (activeLoan && updates.status && updates.status !== copy.status) {
    return {
      ok: false,
      state,
      message: 'Status ketersediaan tidak dapat diubah saat eksemplar memiliki pinjaman aktif.',
    };
  }

  const updatedCopies = state.book_copies.map((c) =>
    c.id === copyId
      ? {
        ...c,
        condition: updates.condition ?? c.condition,
        status: updates.status ?? c.status,
        notes:
          updates.notes !== undefined
            ? updates.notes.trim() || undefined
            : c.notes,
      }
      : c
  );
  const coverUrlUpdate = updates.coverUrl;
  const updatedBooks =
    coverUrlUpdate !== undefined
      ? state.books.map((book) =>
          book.id === copy.book_id
            ? { ...book, cover_url: coverUrlUpdate }
            : book
        )
      : state.books;

  return {
    ok: true,
    message: 'Pengaturan buku di rak berhasil diperbarui.',
    state: {
      ...state,
      books: updatedBooks,
      book_copies: updatedCopies,
    },
  };
}

export function removeBookCopy(
  state: AppState,
  actorId: string,
  copyId: string
): ActionResult {
  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) return { ok: false, state, message: 'Eksemplar tidak ditemukan.' };
  if (copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik yang dapat menghapus buku dari rak.' };
  }

  const activeLoan = getActiveLoanForCopy(state, copyId);
  if (activeLoan || copy.status === 'borrowed') {
    return {
      ok: false,
      state,
      message: 'Buku sedang dalam peminjaman aktif dan belum bisa dihapus.',
    };
  }

  const hasLoanHistory = state.loans.some((l) => l.copy_id === copyId);
  if (hasLoanHistory) {
    return {
      ok: false,
      state,
      message: 'Buku yang memiliki riwayat peminjaman tidak dapat dihapus. Gunakan status "Disimpan Sementara".',
    };
  }

  const title = getBookTitleForCopy(state, copyId);

  return {
    ok: true,
    message: `"${title}" dihapus dari rak bukumu.`,
    state: {
      ...state,
      book_copies: state.book_copies.filter((c) => c.id !== copyId),
      waitlists: state.waitlists.filter((w) => w.copy_id !== copyId),
    },
  };
}
