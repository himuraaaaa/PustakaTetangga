import type { AppState } from '../types/p2p';

export function createSeedNotifications(): Pick<AppState, 'notifications' | 'concurrency_logs'> {
  return {
    notifications: [
      {
        id: 'notif-1',
        user_id: 'u-raka',
        type: 'loan_requested',
        loan_id: 'loan-901',
        message: 'Dimas Wijaya mengajukan permintaan pinjam untuk buku "Jejak Langit Nusantara".',
        read_at: null,
        created_at: '2026-11-29T07:15:00.000Z',
      },
      {
        id: 'notif-2',
        user_id: 'u-raka',
        type: 'handover_partial',
        loan_id: 'loan-902',
        message: 'Nadia Kusuma telah mengonfirmasi penyerahan "Filosofi Teras". Konfirmasi penerimaan Anda untuk mulai masa pinjam.',
        read_at: null,
        created_at: '2026-11-28T16:00:00.000Z',
      },
      {
        id: 'notif-3',
        user_id: 'u-dimas',
        type: 'extension_requested',
        loan_id: 'loan-904',
        message: 'Nadia Kusuma mengajukan perpanjangan +7 hari untuk buku "Laut Bercerita".',
        read_at: null,
        created_at: '2026-11-28T19:00:00.000Z',
      },
      {
        id: 'notif-4',
        user_id: 'u-nadia',
        type: 'loan_returned',
        loan_id: 'loan-905',
        message: 'Pengembalian "Merancang Sistem Terdistribusi" dikonfirmasi. Reputasi Anda bertambah +2.',
        read_at: '2026-11-14T15:00:00.000Z',
        created_at: '2026-11-14T14:30:00.000Z',
      },
    ],
    concurrency_logs: [],
  };
}
