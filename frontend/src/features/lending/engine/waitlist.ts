import { ActionResult, AppState } from '../../../types/p2p';
import { uid } from './utils';

export function joinWaitlist(state: AppState, userId: string, copyId: string): ActionResult {
  const user = state.users.find((u) => u.id === userId);
  if (!user || user.role === 'guest') {
    return { ok: false, state, message: 'Silakan pilih akun anggota terlebih dahulu untuk masuk daftar tunggu.' };
  }

  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) return { ok: false, state, message: 'Buku tidak ditemukan.' };
  if (copy.owner_id === userId) {
    return { ok: false, state, message: 'Kamu tidak perlu masuk daftar tunggu buku milikmu sendiri.' };
  }
  if (copy.status === 'available') {
    return { ok: false, state, message: 'Buku ini sedang tersedia, langsung ajukan pinjam saja.' };
  }

  const alreadyQueued = state.waitlists.some(
    (w) => w.copy_id === copyId && w.user_id === userId && !w.notified_at
  );
  if (alreadyQueued) {
    return { ok: false, state, message: 'Kamu sudah berada dalam daftar tunggu buku ini.' };
  }

  const entry = {
    id: uid('wl'),
    copy_id: copyId,
    user_id: userId,
    created_at: state.simulated_now,
    notified_at: null,
  };

  return {
    ok: true,
    message: 'Berhasil masuk daftar tunggu! Kami akan beri kabar jika buku sudah dikembalikan.',
    state: {
      ...state,
      waitlists: [...state.waitlists, entry],
    },
  };
}

export function leaveWaitlist(state: AppState, userId: string, copyId: string): ActionResult {
  const updated = state.waitlists.filter((w) => !(w.copy_id === copyId && w.user_id === userId));
  return {
    ok: true,
    message: 'Kamu telah keluar dari daftar tunggu.',
    state: {
      ...state,
      waitlists: updated,
    },
  };
}
