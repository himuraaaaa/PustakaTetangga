import { AppState } from '../types/p2p';
import { createSeedCatalog } from './seedCatalog';
import { createSeedCommunity } from './seedCommunity';
import { createSeedCopies } from './seedCopies';
import { createSeedLoanEvents } from './seedLoanEvents';
import { createSeedLoans } from './seedLoans';
import { createSeedNotifications } from './seedNotifications';
import { createSeedUsers } from './seedUsers';

export const BASE_SIMULATED_NOW = '2026-11-29T09:00:00.000Z';

export function createInitialSeedState(): AppState {
  return {
    simulated_now: BASE_SIMULATED_NOW,
    active_user_id: 'u-guest',
    ...createSeedUsers(),
    ...createSeedCatalog(),
    ...createSeedCopies(),
    ...createSeedLoans(),
    ...createSeedLoanEvents(),
    ...createSeedCommunity(),
    ...createSeedNotifications(),
  };
}
