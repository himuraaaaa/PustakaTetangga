import { LoanStatus, NotificationType } from '../types/p2p';

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatDateId(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTHS_ID[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateTimeId(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTHS_ID[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const LOAN_STATUS_META: Record<
  LoanStatus,
  {
    badgeLabel: string;
    badgeClass: string;
    label: string;
    shortDesc: string;
    textClass: string;
  }
> = {
  requested: {
    badgeLabel: 'Menunggu',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    label: 'Menunggu jawaban pemilik',
    shortDesc: 'Pemilik buku belum menanggapi pengajuanmu',
    textClass: 'text-amber-700',
  },
  approved: {
    badgeLabel: 'Siap Ketemu',
    badgeClass: 'border-blue-200 bg-blue-50 text-[#1D4ED8]',
    label: 'Disetujui · Siap serah-terima',
    shortDesc: 'Silakan ketemu langsung untuk serah-terima buku',
    textClass: 'text-[#1D4ED8]',
  },
  handed_over: {
    badgeLabel: 'Dipinjam',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    label: 'Sedang dipinjam',
    shortDesc: 'Buku sedang dibaca oleh peminjam',
    textClass: 'text-emerald-700',
  },
  returned: {
    badgeLabel: 'Selesai',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-700',
    label: 'Sudah dikembalikan',
    shortDesc: 'Peminjaman selesai, buku sudah kembali ke pemilik',
    textClass: 'text-zinc-600',
  },
  rejected: {
    badgeLabel: 'Ditolak',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    label: 'Ditolak pemilik',
    shortDesc: 'Permintaan tidak disetujui pemilik buku',
    textClass: 'text-rose-700',
  },
  cancelled: {
    badgeLabel: 'Dibatalkan',
    badgeClass: 'border-zinc-200 bg-zinc-50 text-zinc-500',
    label: 'Pengajuan dibatalkan',
    shortDesc: 'Pengajuan dibatalkan oleh peminjam',
    textClass: 'text-zinc-500',
  },
  overdue: {
    badgeLabel: 'Lewat Tempo',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    label: 'Lewat jatuh tempo',
    shortDesc: 'Melewati tanggal pengembalian yang disepakati',
    textClass: 'text-red-700',
  },
  disputed: {
    badgeLabel: 'Ditinjau',
    badgeClass: 'border-purple-200 bg-purple-50 text-purple-700',
    label: 'Dalam peninjauan',
    shortDesc: 'Sedang ditinjau oleh pengelola komunitas',
    textClass: 'text-purple-700',
  },
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  loan_requested: 'Permintaan Pinjam Baru',
  loan_approved: 'Permintaan Disetujui',
  loan_rejected: 'Permintaan Ditolak',
  loan_cancelled: 'Pengajuan Dibatalkan',
  handover_partial: 'Konfirmasi Serah-Terima',
  handover_complete: 'Buku Resmi Dipinjam',
  extension_requested: 'Permintaan Tambah Waktu',
  extension_approved: 'Tambahan Waktu Disetujui',
  extension_rejected: 'Tambahan Waktu Ditolak',
  loan_returned: 'Buku Dikembalikan',
  loan_rated: 'Penilaian Peminjaman',
  reputation_changed: 'Perubahan Reputasi',
  waitlist_available: 'Buku Daftar Tunggu Tersedia',
  due_soon: 'Pengingat Jatuh Tempo',
  overdue_alert: 'Peringatan Keterlambatan',
};
