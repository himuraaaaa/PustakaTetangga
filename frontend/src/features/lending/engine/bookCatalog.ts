import {
  ActionResult,
  AppState,
  Book,
  BookCopy,
  CopyCondition,
} from '../../../types/p2p';
import { uid } from './utils';

export interface RegisterCopyPayload {
  bookId?: string;
  title: string;
  author: string;
  categoryId: string;
  isbn?: string;
  synopsis?: string;
  coverUrl?: string | null;
  condition: CopyCondition;
  notes: string;
}

export function buildBookRecord(
  books: Book[],
  payload: {
    title: string;
    author: string;
    isbn?: string;
    category_id: string;
    synopsis?: string;
    cover_url?: string | null;
  }
): Book {
  const accents = ['#2563EB', '#0D9488', '#D97706', '#4F46E5', '#059669'];
  return {
    id: uid('book'),
    isbn: payload.isbn?.trim() || '978-602-000-000-0',
    title: payload.title.trim(),
    author: payload.author.trim(),
    cover_url: payload.cover_url ?? null,
    accent_hex: accents[books.length % accents.length],
    synopsis:
      payload.synopsis?.trim() ||
      'Judul buku yang dibagikan oleh anggota komunitas PustakaTetangga.',
    category_id: payload.category_id,
  };
}

export function registerBookCopyEntry(
  state: AppState,
  ownerId: string,
  payload: RegisterCopyPayload
): ActionResult {
  const owner = state.users.find((u) => u.id === ownerId);
  if (!owner || owner.role === 'guest') {
    return { ok: false, state, message: 'Hanya Member atau Admin yang dapat mendaftarkan eksemplar.' };
  }

  const trimmedTitle = payload.title.trim();
  const trimmedAuthor = payload.author.trim();
  if (!trimmedTitle) {
    return { ok: false, state, message: 'Judul buku wajib diisi.' };
  }

  const matchedById = payload.bookId
    ? state.books.find(
      (b) =>
        b.id === payload.bookId &&
        b.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
    )
    : undefined;

  const matchedByTitle =
    matchedById ??
    state.books.find(
      (b) =>
        b.title.trim().toLowerCase() === trimmedTitle.toLowerCase() &&
        (!trimmedAuthor ||
          b.author.trim().toLowerCase() === trimmedAuthor.toLowerCase())
    );

  let targetBook = matchedByTitle;
  let updatedBooks = state.books;
  const uploadedCoverUrl = payload.coverUrl?.trim() || null;

  if (!targetBook) {
    if (!trimmedAuthor) {
      return { ok: false, state, message: 'Nama penulis wajib diisi untuk buku baru.' };
    }
    if (!uploadedCoverUrl) {
      return { ok: false, state, message: 'Sampul buku wajib diunggah untuk judul baru.' };
    }
    const validCategory = state.categories.some((c) => c.id === payload.categoryId);
    if (!validCategory) {
      return { ok: false, state, message: 'Pilih kategori buku terlebih dahulu.' };
    }
    targetBook = buildBookRecord(state.books, {
      title: trimmedTitle,
      author: trimmedAuthor,
      isbn: payload.isbn,
      category_id: payload.categoryId,
      synopsis: payload.synopsis,
      cover_url: uploadedCoverUrl,
    });
    updatedBooks = [targetBook, ...state.books];
  } else if (uploadedCoverUrl && uploadedCoverUrl !== targetBook.cover_url) {
    const updatedBook = { ...targetBook, cover_url: uploadedCoverUrl };
    targetBook = updatedBook;
    updatedBooks = state.books.map((book) =>
      book.id === updatedBook.id ? updatedBook : book
    );
  }

  const newCopy: BookCopy = {
    id: uid('copy'),
    book_id: targetBook.id,
    owner_id: ownerId,
    holder_id: ownerId,
    condition: payload.condition,
    status: 'available',
    notes: payload.notes.trim() || undefined,
  };

  return {
    ok: true,
    message: `Buku "${targetBook.title}" berhasil ditambahkan ke rakmu.`,
    state: {
      ...state,
      books: updatedBooks,
      book_copies: [newCopy, ...state.book_copies],
    },
  };
}
