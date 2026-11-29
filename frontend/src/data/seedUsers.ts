import type { AppState } from '../types/p2p';

export function createSeedUsers(): Pick<AppState, 'users'> {
  return {
    users: [
      {
        id: 'u-guest',
        name: 'Pengunjung Tamu',
        email: 'guest@pustakatetangga.id',
        role: 'guest',
        city: 'Indonesia',
        reputation_score: 100,
        created_at: '2026-10-01T08:00:00.000Z',
      },
      {
        id: 'u-raka',
        name: 'Raka Pratama',
        email: 'raka@pustakatetangga.id',
        role: 'member',
        city: 'Jakarta Selatan',
        reputation_score: 102,
        created_at: '2026-10-05T08:00:00.000Z',
      },
      {
        id: 'u-nadia',
        name: 'Nadia Kusuma',
        email: 'nadia@pustakatetangga.id',
        role: 'member',
        city: 'Bandung',
        reputation_score: 104,
        created_at: '2026-10-08T08:00:00.000Z',
      },
      {
        id: 'u-dimas',
        name: 'Dimas Wijaya',
        email: 'dimas@pustakatetangga.id',
        role: 'member',
        city: 'Yogyakarta',
        reputation_score: 94,
        created_at: '2026-10-12T08:00:00.000Z',
      },
      {
        id: 'u-sinta',
        name: 'Sinta Lestari',
        email: 'sinta@pustakatetangga.id',
        role: 'member',
        city: 'Jakarta Pusat',
        reputation_score: 100,
        created_at: '2026-10-15T08:00:00.000Z',
      },
      {
        id: 'u-admin',
        name: 'Admin Pustaka',
        email: 'admin@pustakatetangga.id',
        role: 'admin',
        city: 'Jakarta',
        reputation_score: 100,
        created_at: '2026-10-01T08:00:00.000Z',
      },
    ],
  };
}
