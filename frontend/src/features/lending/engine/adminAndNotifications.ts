import { ActionResult, AppState } from '../../../types/p2p';
import { uid } from './utils';
import { buildBookRecord } from './bookCatalog';

export function adminAddCategory(state: AppState, actorId: string, name: string): ActionResult {
  const actor = state.users.find((u) => u.id === actorId);
  if (!actor || actor.role !== 'admin') {
    return { ok: false, state, message: 'Akses ditolak: Hanya Admin yang dapat menambah kategori.' };
  }
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, state, message: 'Nama kategori wajib diisi.' };
  if (state.categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, state, message: 'Kategori tersebut sudah terdaftar.' };
  }

  return {
    ok: true,
    message: `Kategori "${trimmed}" ditambahkan.`,
    state: {
      ...state,
      categories: [...state.categories, { id: uid('cat'), name: trimmed }],
    },
  };
}

export function adminAddBook(
  state: AppState,
  actorId: string,
  payload: { title: string; author: string; isbn: string; category_id: string; synopsis: string }
): ActionResult {
  const actor = state.users.find((u) => u.id === actorId);
  if (!actor || actor.role !== 'admin') {
    return { ok: false, state, message: 'Akses ditolak: Hanya Admin yang dapat menambah katalog judul.' };
  }

  if (!payload.title.trim() || !payload.author.trim() || !payload.category_id) {
    return { ok: false, state, message: 'Judul, penulis, dan kategori wajib diisi.' };
  }

  const newBook = buildBookRecord(state.books, {
    title: payload.title,
    author: payload.author,
    isbn: payload.isbn,
    category_id: payload.category_id,
    synopsis: payload.synopsis || 'Judul baru ditambahkan ke katalog komunitas PustakaTetangga.',
  });

  return {
    ok: true,
    message: `Buku "${newBook.title}" ditambahkan ke katalog master.`,
    state: {
      ...state,
      books: [newBook, ...state.books],
    },
  };
}

export function markNotificationRead(state: AppState, notificationId: string): AppState {
  return {
    ...state,
    notifications: state.notifications.map((n) =>
      n.id === notificationId ? { ...n, read_at: n.read_at || state.simulated_now } : n
    ),
  };
}

export function markAllNotificationsRead(state: AppState, userId: string): AppState {
  return {
    ...state,
    notifications: state.notifications.map((n) =>
      n.user_id === userId ? { ...n, read_at: n.read_at || state.simulated_now } : n
    ),
  };
}
