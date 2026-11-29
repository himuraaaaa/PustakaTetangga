import { getDaysDiff } from '../../engine/lendingEngine';
import { AppState } from '../../types/p2p';
import { TrustMetricAxis } from '../../components/TrustRadarChart';

export interface ProfileMetrics {
  borrowedLoans: AppState['loans'];
  lentLoans: AppState['loans'];
  ownedCopies: AppState['book_copies'];
  returnedBorrowed: AppState['loans'];
  totalOnTime: number;
  totalLate: number;
  fulfilledLent: number;
  radarMetrics: TrustMetricAxis[];
  trustIndex: number;
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function calculateProfileMetrics(state: AppState, userId: string): ProfileMetrics {
  const borrowedLoans = state.loans.filter((loan) => loan.borrower_id === userId);
  const ownedCopies = state.book_copies.filter((copy) => copy.owner_id === userId);
  const ownedCopyIds = new Set(ownedCopies.map((copy) => copy.id));
  const lentLoans = state.loans.filter((loan) => ownedCopyIds.has(loan.copy_id));
  const returnedBorrowed = borrowedLoans.filter((loan) => loan.status === 'returned');
  const overdueBorrowed = borrowedLoans.filter((loan) => loan.status === 'overdue');
  const onTimeBorrowed = returnedBorrowed.filter(
    (loan) =>
      !loan.due_date ||
      !loan.returned_at ||
      getDaysDiff(loan.returned_at, loan.due_date) <= 0
  );
  const lateReturnedBorrowed = returnedBorrowed.filter(
    (loan) =>
      loan.due_date && loan.returned_at && getDaysDiff(loan.returned_at, loan.due_date) > 0
  );
  const userReputationEvents = state.reputation_events.filter(
    (event) => event.user_id === userId
  );
  const positiveReputationEvents = userReputationEvents.filter((event) => event.delta > 0);
  const negativeReputationEvents = userReputationEvents.filter((event) => event.delta < 0);
  const standaloneOnTime = positiveReputationEvents.filter((event) => !event.loan_id).length;
  const standaloneLate = negativeReputationEvents.filter((event) => !event.loan_id).length;
  const totalOnTime = onTimeBorrowed.length + standaloneOnTime;
  const totalLate = lateReturnedBorrowed.length + overdueBorrowed.length + standaloneLate;
  const punctualityScore = clampScore(80 + totalOnTime * 10 - totalLate * 15);
  const disputedCount = borrowedLoans.filter((loan) => loan.status === 'disputed').length;
  const goodConditionCopies = ownedCopies.filter(
    (copy) => copy.condition === 'Baru' || copy.condition === 'Baik'
  ).length;
  const bookCareScore = clampScore(
    76 + returnedBorrowed.length * 6 + goodConditionCopies * 5 - disputedCount * 25
  );
  const activeWaitlists = state.waitlists.filter((entry) => entry.user_id === userId).length;
  const fulfilledLent = lentLoans.filter((loan) =>
    ['handed_over', 'returned', 'overdue'].includes(loan.status)
  ).length;
  const communityScore = clampScore(
    28 +
      ownedCopies.length * 16 +
      fulfilledLent * 14 +
      returnedBorrowed.length * 6 +
      activeWaitlists * 4
  );
  const radarMetrics: TrustMetricAxis[] = [
    {
      key: 'punctuality',
      label: 'Ketepatan Waktu',
      score: punctualityScore,
      detail: `${totalOnTime} kali tepat waktu · ${totalLate} kali terlambat`,
    },
    {
      key: 'book_care',
      label: 'Merawat Buku',
      score: bookCareScore,
      detail: `${returnedBorrowed.length} buku kembali mulus · ${goodConditionCopies} koleksi terawat`,
    },
    {
      key: 'community',
      label: 'Berbagi di Komunitas',
      score: communityScore,
      detail: `${ownedCopies.length} buku dibagikan · ${fulfilledLent} kali meminjamkan`,
    },
  ];

  return {
    borrowedLoans,
    lentLoans,
    ownedCopies,
    returnedBorrowed,
    totalOnTime,
    totalLate,
    fulfilledLent,
    radarMetrics,
    trustIndex: Math.round((punctualityScore + bookCareScore + communityScore) / 3),
  };
}
