import type { AppState } from '../types/p2p';

import coverFilosofiTeras from '../assets/images/cover_filosofi_teras_1795948040603.jpg';
import coverJejakNusantara from '../assets/images/cover_jejak_nusantara_1795948041342.jpg';
import coverKebiasaanMikro from '../assets/images/cover_kebiasaan_mikro_1795948042123.jpg';
import coverLautBercerita from '../assets/images/cover_laut_bercerita_1795948042834.jpg';
import coverSejarahManusia from '../assets/images/cover_sejarah_manusia_1795948043978.jpg';
import coverSistemTerdistribusi from '../assets/images/cover_sistem_terdistribusi_1795948043363.jpg';

export function createSeedCatalog(): Pick<AppState, 'categories' | 'books'> {
  return {
    categories: [
      { id: 'cat-fiksi', name: 'Fiksi Sastra' },
      { id: 'cat-filsafat', name: 'Filsafat & Psikologi' },
      { id: 'cat-produktivitas', name: 'Produktivitas' },
      { id: 'cat-teknologi', name: 'Teknologi & Sistem' },
      { id: 'cat-sejarah', name: 'Sejarah & Antropologi' },
      { id: 'cat-esai', name: 'Esai & Budaya' },
    ],
    books: [
      {
        id: 'book-1',
        isbn: '978-602-03-8591-6',
        title: 'Jejak Langit Nusantara',
        author: 'Pramoedya Ananta S.',
        cover_url: coverJejakNusantara,
        accent_hex: '#1D4ED8',
        synopsis:
          'Roman sejarah tentang pergerakan intelektual muda di awal abad ke-20 yang membangun kesadaran kebangsaan melalui pers dan tulisan.',
        category_id: 'cat-fiksi',
      },
      {
        id: 'book-2',
        isbn: '978-602-481-092-4',
        title: 'Filosofi Teras',
        author: 'Henry Manampiring',
        cover_url: coverFilosofiTeras,
        accent_hex: '#0F766E',
        synopsis:
          'Pengantar filsafat Stoisisme kuno yang dikemas relevan untuk mengatasi kecemasan modern, membangun ketangguhan mental, dan fokus pada kendali diri.',
        category_id: 'cat-filsafat',
      },
      {
        id: 'book-3',
        isbn: '978-602-06-3317-6',
        title: 'Kebiasaan Mikro',
        author: 'James Clear',
        cover_url: coverKebiasaanMikro,
        accent_hex: '#EA580C',
        synopsis:
          'Kerangka praktis membentuk kebiasaan baik dan menghilangkan pola buruk melalui peningkatan 1% setiap hari berbasis sistem dan identitas.',
        category_id: 'cat-produktivitas',
      },
      {
        id: 'book-4',
        isbn: '978-602-424-694-5',
        title: 'Laut Bercerita',
        author: 'Leila S. Chudori',
        cover_url: coverLautBercerita,
        accent_hex: '#1E3A8A',
        synopsis:
          'Kisah persahabatan, keberanian aktivis mahasiswa, dan penantian keluarga yang terus menjaga ingatan serta harapan di tengah gelombang sejarah.',
        category_id: 'cat-fiksi',
      },
      {
        id: 'book-5',
        isbn: '978-1-449-37332-0',
        title: 'Merancang Sistem Terdistribusi',
        author: 'Martin Kleppmann',
        cover_url: coverSistemTerdistribusi,
        accent_hex: '#2563EB',
        synopsis:
          'Bedah mendalam arsitektur aplikasi intensif data: transaksi, isolasi, konkurensi, replikasi, partisi, hingga jaminan konsistensi sistem.',
        category_id: 'cat-teknologi',
      },
      {
        id: 'book-6',
        isbn: '978-602-424-416-3',
        title: 'Sejarah Singkat Manusia',
        author: 'Yuval Noah Harari',
        cover_url: coverSejarahManusia,
        accent_hex: '#059669',
        synopsis:
          'Penelusuran evolusi Homo sapiens dari revolusi kognitif, pertanian, hingga penyatuan umat manusia melalui bahasa, mitos kolektif, dan sains.',
        category_id: 'cat-sejarah',
      },
      {
        id: 'book-7',
        isbn: '978-602-03-3189-8',
        title: 'Seni Membaca Kota',
        author: 'Nirwan Arsuka',
        cover_url: null,
        accent_hex: '#0284C7',
        synopsis:
          'Kumpulan esai tentang ruang publik, perpustakaan jalanan, dan perjumpaan warga di sudut-sudut kota Indonesia.',
        category_id: 'cat-esai',
      },
      {
        id: 'book-8',
        isbn: '978-623-241-118-0',
        title: 'Arsitektur Backend Modern',
        author: 'Budi Rahardjo',
        cover_url: null,
        accent_hex: '#4F46E5',
        synopsis:
          'Panduan membangun layanan backend tangguh dengan pendekatan clean architecture, migrasi skema, dan pengujian integrasi.',
        category_id: 'cat-teknologi',
      },
    ],
  };
}
