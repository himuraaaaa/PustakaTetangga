import { Calendar, MapPin } from 'lucide-react';
import { User } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { ProfileMetrics } from '../../pages/user-profile/profileMetrics';

export function ProfileIdentity({
  profileUser,
  metrics,
}: {
  profileUser: User;
  metrics: ProfileMetrics;
}) {
  return (
    <>
      <div className="flex items-start gap-4 pb-6 border-b border-[#E6E4DD]">
        <div className="flex h-12 w-12 items-center justify-center rounded-md border border-zinc-900 bg-zinc-900 text-white font-display text-base font-bold shrink-0">
          {profileUser.name
            .split(' ')
            .map((word) => word[0])
            .slice(0, 2)
            .join('')}
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-bold text-zinc-900">
              {profileUser.name}
            </h2>
            {profileUser.role === 'admin' && (
              <span className="text-xs font-semibold text-[#E85D2A]">
                Pengelola Komunitas
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-zinc-400" />
              {profileUser.city || 'Lokasi belum diisi'}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
              Bergabung {formatDateId(profileUser.created_at)}
            </span>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#E6E4DD] pb-6 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E4DD]">
        <div className="py-2 lg:pr-6">
          <p className="text-xs text-zinc-500">Buku Pernah Dipinjam</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-zinc-900 tabular-nums">
              {metrics.borrowedLoans.length}
            </span>
            <span className="text-xs text-zinc-400">kali</span>
          </div>
        </div>
        <div className="py-2 lg:px-6">
          <p className="text-xs text-zinc-500">Kembali Tepat Waktu</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-emerald-700 tabular-nums">
              {metrics.totalOnTime}
            </span>
            <span className="text-xs text-zinc-400">{metrics.totalLate} telat</span>
          </div>
        </div>
        <div className="py-2 lg:px-6">
          <p className="text-xs text-zinc-500">Koleksi Dibagikan</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[#1D4ED8] tabular-nums">
              {metrics.ownedCopies.length}
            </span>
            <span className="text-xs text-zinc-400">{metrics.fulfilledLent} kali dipinjam</span>
          </div>
        </div>
        <div className="py-2 lg:pl-6">
          <p className="text-xs text-zinc-500">Indeks Kepercayaan</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-zinc-900 tabular-nums">
              {metrics.trustIndex}
            </span>
            <span className="text-xs text-zinc-400">dari 100</span>
          </div>
        </div>
      </div>
    </>
  );
}
