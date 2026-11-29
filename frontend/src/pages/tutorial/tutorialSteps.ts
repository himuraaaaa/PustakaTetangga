export interface TutorialStep {
  id: string;
  target: string;
  tab: 'catalog' | 'loans' | 'my-copies' | 'profile';
  title: string;
  description: string;
  tip: string;
  actionLabel?: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'browse-books',
    target: 'catalog-shelf',
    tab: 'catalog',
    title: '1. Cari & Pilih Buku di Sekitarmu',
    description:
      'Semua peminjaman dimulai dari sini. Gunakan kolom pencarian atau filter kategori untuk menemukan buku yang ingin kamu baca, lalu klik "Lihat Pemilik".',
    tip: 'Setiap buku bisa dimiliki oleh beberapa pembaca berbeda di kota yang berbeda.',
    actionLabel: 'Buka Contoh Pemilik Buku',
  },
  {
    id: 'borrow-duration',
    target: 'catalog-filters',
    tab: 'catalog',
    title: '2. Ajukan Pinjam atau Daftar Tunggu',
    description:
      'Setelah memilih pemilik buku, tentukan lama pinjam (7, 14, atau 21 hari) lalu klik "Ajukan Pinjam". Jika buku sedang dipinjam orang lain, kamu bisa klik "Ikut Daftar Tunggu".',
    tip: 'Kamu bisa meminjam maksimal 3 buku secara bersamaan tanpa biaya sewa.',
  },
  {
    id: 'handover-flow',
    target: 'loans-list',
    tab: 'loans',
    title: '3. Ketemu Langsung & Konfirmasi Serah-Terima',
    description:
      'Saat pemilik menyetujui permintaanmu, status berubah menjadi "Siap Ketemu". Setelah bertemu dan buku berpindah tangan, masing-masing pihak menekan tombol konfirmasi.',
    tip: 'Batas waktu pengembalian baru mulai dihitung setelah kedua pihak sama-sama mengonfirmasi.',
  },
  {
    id: 'share-own-books',
    target: 'my-copies-form',
    tab: 'my-copies',
    title: '4. Bagikan Koleksi & Kelola Buku Dipinjamkan',
    description:
      'Punya buku bagus yang menganggur di rak? Klik tombol "Tambah Koleksi" untuk membuka halaman tambah buku, lalu pilih kondisi fisik dan tulis catatan lokasi ketemuan yang nyaman untukmu.',
    tip: 'Kamu bisa menutup sementara status buku kapan saja, sekaligus menyetujui permintaan pinjam yang masuk langsung di kartu bukumu.',
  },
  {
    id: 'trust-profile',
    target: 'profile-radar',
    tab: 'profile',
    title: '5. Bangun Kepercayaan Pembaca',
    description:
      'Mengembalikan buku tepat waktu dan merawatnya dengan baik akan menaikkan skor kepercayaanmu. Grafik ini membantu pemilik buku merasa tenang saat meminjamkan bukunya.',
    tip: 'Coba ganti akun lewat menu "Akun" di kanan atas untuk merasakan peran peminjam dan pemilik!',
  },
];
