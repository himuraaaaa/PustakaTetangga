import type { AppState } from '../types/p2p';

export function createSeedCommunity(): Pick<AppState, 'waitlists' | 'reputation_events'> {
  return {
    waitlists: [
      {
        id: 'wl-1',
        copy_id: 'copy-104',
        user_id: 'u-nadia',
        created_at: '2026-11-20T10:00:00.000Z',
        notified_at: null,
      },
      {
        id: 'wl-2',
        copy_id: 'copy-104',
        user_id: 'u-dimas',
        created_at: '2026-11-22T12:30:00.000Z',
        notified_at: null,
      },
    ],
    reputation_events: [
      {
        id: 'rep-1',
        user_id: 'u-raka',
        loan_id: null,
        delta: 2,
        reason: 'Pengembalian tepat waktu pada transaksi sebelumnya',
        created_at: '2026-11-10T10:00:00.000Z',
      },
      {
        id: 'rep-2',
        user_id: 'u-nadia',
        loan_id: 'loan-905',
        delta: 2,
        reason: 'Dikembalikan tepat waktu (Merancang Sistem Terdistribusi)',
        created_at: '2026-11-14T14:30:00.000Z',
      },
      {
        id: 'rep-3',
        user_id: 'u-nadia',
        loan_id: null,
        delta: 2,
        reason: 'Pengembalian tepat waktu pada transaksi sebelumnya',
        created_at: '2026-10-25T16:00:00.000Z',
      },
      {
        id: 'rep-4',
        user_id: 'u-dimas',
        loan_id: null,
        delta: -6,
        reason: 'Pengembalian terlambat 1 hari (-5 dasar, -1/hari)',
        created_at: '2026-10-29T18:00:00.000Z',
      },
    ],
  };
}
