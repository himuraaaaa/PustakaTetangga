import { Award, ArrowRight, BookOpen, Settings2 } from 'lucide-react';
import { useMemo } from 'react';
import { ProfileIdentity } from '../../components/user-profile/ProfileIdentity';
import { calculateProfileMetrics } from './profileMetrics';
import { AppState } from '../../types/p2p';

interface UserProfileViewProps {
  state: AppState;
  inspectedUserId: string;
  onNavigateReputation: () => void;
  onNavigateLoanHistory: () => void;
  onNavigateAccount: () => void;
}

export function UserProfileView({
  state,
  inspectedUserId,
  onNavigateReputation,
  onNavigateLoanHistory,
  onNavigateAccount,
}: UserProfileViewProps) {
  const profileUsers = state.users.filter((user) => user.role !== 'guest');
  const profileUser =
    profileUsers.find((user) => user.id === inspectedUserId) ??
    profileUsers.find((user) => user.id === state.active_user_id) ??
    profileUsers[0];
  const metrics = useMemo(
    () => profileUser ? calculateProfileMetrics(state, profileUser.id) : null,
    [
      profileUser?.id,
      state.loans,
      state.book_copies,
      state.reputation_events,
      state.waitlists,
    ]
  );

  if (!profileUser || !metrics) return null;
  const isOwnProfile = profileUser.id === state.active_user_id;

  return (
    <div className="space-y-8">
      <ProfileIdentity profileUser={profileUser} metrics={metrics} />
      {isOwnProfile && (
        <section aria-label="Pengaturan profil" className="grid gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={onNavigateReputation}
            className="group rounded-lg border border-[#E6E4DD] bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
          >
            <Award className="h-5 w-5 text-[#1D4ED8]" />
            <span className="mt-4 flex items-center justify-between gap-2">
              <span className="font-display font-bold text-zinc-900">Penilaian Saya</span>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-sm text-zinc-500">
              Skor saat ini: {profileUser.reputation_score} poin
            </span>
          </button>
          <button
            type="button"
            onClick={onNavigateLoanHistory}
            className="group rounded-lg border border-[#E6E4DD] bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
          >
            <BookOpen className="h-5 w-5 text-[#1D4ED8]" />
            <span className="mt-4 flex items-center justify-between gap-2">
              <span className="font-display font-bold text-zinc-900">Riwayat Pinjam-Meminjam</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-sm text-zinc-500">
              {metrics.borrowedLoans.length} kali meminjam · {metrics.lentLoans.length} kali meminjamkan
            </span>
          </button>
          <button
            type="button"
            onClick={onNavigateAccount}
            className="group rounded-lg border border-[#E6E4DD] bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
          >
            <Settings2 className="h-5 w-5 text-[#1D4ED8]" />
            <span className="mt-4 flex items-center justify-between gap-2">
              <span className="font-display font-bold text-zinc-900">Kelola Akun Saya</span>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-sm text-zinc-500">
              {profileUser.city ? `Lokasi: ${profileUser.city}` : 'Lengkapi lokasi dan atur kata sandi'}
            </span>
          </button>
        </section>
      )}
    </div>
  );
}
