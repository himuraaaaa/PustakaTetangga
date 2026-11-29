# PustakaTetangga — Aplikasi Pinjam Buku P2P Interaktif

Aplikasi web interaktif untuk platform tukar-pinjam buku peer-to-peer (P2P) berbasis komunitas yang dibangun dengan React dan state management lokal persisten, memprioritaskan alur inti peminjaman, state machine transisi status, pencegahan pinjam ganda (konkurensi), waitlist per eksemplar, dan sistem reputasi yang dapat diaudit.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Keputusan utama berikut telah dikonfirmasi pada tahap klarifikasi awal dan menjadi acuan utama rancangan aplikasi ini:

- **Fokus Pembangunan Awal (Confirmed)**: Memulai dari **alur inti peminjaman dan model data** (state machine peminjaman, aturan bisnis, pencatatan audit log, dan relasi antar entitas `books -> book_copies -> loans`) sebelum ekspansi ke integrasi eksternal.
- **Pendekatan Implementasi (Confirmed)**: **Frontend React interaktif dengan simulasi state lokal** yang tersimpan di `localStorage` (lengkap dengan data seed awal dan tombol reset), sehingga seluruh skenario multi-pengguna dapat diuji langsung di browser tanpa server eksternal.
- **Cakupan Fitur Tahap Pertama (Confirmed)**: **MVP inti + Waitlist per eksemplar + Sistem Reputasi otomatis** (katalog buku dengan pencarian/filter/pagination, pendaftaran eksemplar fisik, alur pinjam lengkap beserta konfirmasi dua pihak, perpanjangan, notifikasi dalam aplikasi, dan admin katalog/kategori). Fitur opsional seperti lookup ISBN Open Library, review dua arah, dan Redis caching disiapkan pada struktur data namun ditunda ke fase lanjutan.
- **Arah Visual (Confirmed)**: **Komunitas ramah dengan aksen warna cerah** — kanvas terang yang bersih dan lapang, aksen biru cerah dan teal yang mengundang rasa percaya antar pembaca, serta indikator status semantik yang jelas.
- **Rekomendasi Default (Open Choice)**: Karena alur P2P membutuhkan interaksi dua pihak (Peminjam dan Pemilik) serta Admin, aplikasi akan menyediakan **Pengalih Akun Simulasi (Actor Switcher)** di toolbar workspace agar Anda bisa berpindah peran secara instan antara Guest, beberapa Member (mis. Raka, Nadia, Dimas), dan Admin untuk menguji seluruh siklus hidup peminjaman dari ujung ke ujung.

---

## 1. Overview & Core Concept

- **What It Does**: Memungkinkan anggota komunitas mendaftarkan buku fisik pribadi mereka sebagai eksemplar yang bisa dipinjam langsung oleh anggota lain (serah-terima tatap muka), memproses seluruh siklus transaksi pinjam melalui state machine yang ketat, mengelola antrean tunggu (waitlist) per eksemplar, dan menghitung skor reputasi secara otomatis dari riwayat pengembalian.
- **Target Audience / Persona**:
  - **Guest**: Pengunjung yang menelusuri katalog judul buku, melihat ketersediaan eksemplar per kota, atau masuk ke akun simulasi.
  - **Member (Pemilik & Peminjam)**: Pembaca yang meminjamkan buku koleksinya (menyetujui/menolak request, mengonfirmasi serah-terima dan pengembalian) sekaligus meminjam buku dari anggota lain (mengajukan pinjam, konfirmasi terima, mengajukan perpanjangan, atau masuk waitlist).
  - **Admin**: Pengelola katalog judul buku master, kategori, dan pemantau laporan aktivitas/keterlambatan komunitas.
- **Key Value**: Melampaui aplikasi CRUD sederhana dengan menampilkan logika domain nyata — memastikan 1 eksemplar tidak pernah bisa dipinjam oleh dua orang secara bersamaan, mendokumentasikan setiap transisi status ke dalam `loan_events`, serta menghitung reputasi secara transparan dan dapat diaudit.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Alur Utama Peminjaman & Konfirmasi Tatap Muka (Core Lending Flow)**:
   - Peminjam membuka **Katalog Buku** atau **Workspace Peminjaman**, memilih judul buku, lalu memilih **eksemplar fisik spesifik** berdasarkan kondisi buku, kota pemilik, dan skor reputasi pemilik.
   - Peminjam mengajukan permintaan pinjam (durasi default 14 hari, batas maksimal 3 pinjaman aktif per user). Status menjadi `requested`.
   - Pengalih aktor berpindah ke **Pemilik**; di tab **Permintaan Masuk**, Pemilik meninjau profil & skor reputasi Peminjam lalu memilih **Setujui** (`approved`) atau **Tolak** (`rejected` dengan alasan wajib yang masuk ke notifikasi Peminjam tanpa dioper otomatis ke eksemplar lain).
   - Saat bertemu tatap muka, **Pemilik** dan **Peminjam** masing-masing menekan **Konfirmasi Serah-Terima**. Hanya ketika kedua timestamp (`owner_confirmed_at` dan `borrower_confirmed_at`) terisi, status otomatis berubah menjadi `handed_over` dan `due_date` mulai dihitung.
   - Selama masa pinjam, Peminjam dapat mengajukan **Perpanjangan 7 Hari** (maksimal 1 kali, butuh persetujuan Pemilik).
   - Saat buku dikembalikan, **Pemilik** menekan **Konfirmasi Pengembalian** (`returned`), eksemplar kembali `available`, antrean pertama di `waitlists` langsung mendapat notifikasi, dan skor reputasi Peminjam diperbarui otomatis.

2. **Simulasi Konkurensi & Penjadwalan (Concurrency & Time-Travel Simulator)**:
   - Panel **Simulasi Sistem** di workspace memungkinkan pengguna menguji dua skenario kritis dari Grand Design:
     - **Simulasi Request Ganda (Locking)**: Memicu beberapa permintaan bersamaan terhadap satu eksemplar yang sama; sistem memvalidasi kunci atomik (`uq_active_loan_per_copy`) sehingga hanya satu permintaan yang lolos dan sisanya ditolak dengan pesan konflik serta tawaran masuk **Waitlist**.
     - **Simulasi Waktu / Cron Overdue**: Memajukan tanggal simulasi melewati `due_date` untuk memicu transisi otomatis `handed_over -> overdue`, menampilkan **Saran Kompensasi** di UI (diselesaikan secara pribadi di luar aplikasi), dan menghitung penalti reputasi saat buku akhirnya dikembalikan terlambat.

3. **Alur Waitlist & Reputasi**:
   - Jika eksemplar sedang berstatus `borrowed`, Member lain dapat menekan **Masuk Waitlist** pada eksemplar tersebut dan melihat posisi antreannya.
   - Setiap perubahan reputasi (`+2` tepat waktu, `-5 - 1/hari` terlambat) tercatat dalam tabel riwayat `reputation_events` di halaman **Profil & Reputasi** tanpa pemblokiran otomatis — Pemilik tetap memegang kendali keputusan.

### Visual Identity & Theme

- **Aesthetic Direction**: Cerah, hangat, dan ramah komunitas — layaknya ruang baca komunitas modern yang tertata rapi, jauh dari kesan kaku atau gelap berlebihan, namun tetap presisi untuk memantau status transaksi dan tabel audit.
- **Color Palette & Mood (60-30-10 Discipline)**:
  - **60% Dominant Neutral Canvas**: Latar utama putih bersih dan abu-abu sangat lembut (`#F8FAFC` / `#FFFFFF`) agar sampul buku dan teks berkapasitas tinggi nyaman dibaca.
  - **30% Structural Surfaces**: Permukaan kartu dan sidebar berwarna putih/slate netral (`#FFFFFF`, `#F1F5F9`) dengan batas garis tipis `1px` (`#E2E8F0`), tanpa bayangan bertumpuk atau kartu di dalam kartu.
  - **10% Bright Community Accents**: Biru kobalt cerah (`#2563EB`) untuk aksi utama dan tab aktif, dipadukan dengan warna semantik yang selalu berpasangan dengan label teks eksplisit: Hijau Emerald (`#16A34A`) untuk `available` / `returned` / tepat waktu, Amber (`#D97706`) untuk `requested` / `approved` / mendekati jatuh tempo, dan Merah Crimson (`#DC2626`) untuk `overdue` / `rejected`.
- **Typography & Hierarchy**:
  - **Display & Navigasi**: `Plus Jakarta Sans` (SemiBold/Bold) untuk judul halaman, judul buku, dan penekanan hierarki yang ramah dan modern.
  - **Body Prose**: `DM Sans` (Regular/Medium) pada ukuran `14px`–`15px` untuk deskripsi sinopsis, aturan bisnis, dan isi notifikasi.
  - **Data & Audit**: `JetBrains Mono` dengan `tabular-nums` untuk ID pinjaman, tanggal jatuh tempo, delta reputasi (`+2`, `-8`), serta jejak waktu `loan_events`.
- **Component Styling & Layout**:
  - **Workspace Layout**: Sidebar kiri (`256px`) untuk navigasi utama (Alur Pinjam & Transaksi, Katalog Buku, Koleksi Eksemplar Saya, Reputasi & Audit Log, Simulasi Sistem, Panel Admin) + Header atas 3-zona ringkas (Judul Halaman/Breadcrumb, Notifikasi dengan badge jumlah belum dibaca, dan Pengalih Aktor Simulasi).
  - **Zero-Pill Discipline**: Metadata buku (penulis, kategori, kota, kondisi, skor reputasi) disajikan sebagai teks bersih dengan pemisah `·` (`Fiksi · Jakarta · Kondisi Baik · Skor 102`), bukan deretan pill kapsul warna-warni. Kontrol filter status menggunakan segmented tabs interaktif yang rapi.

### Interactive Feedback & Motion

- Transisi tab, pembukaan drawer detail pinjaman/audit log, dan feedback tombol disetel cepat ($\le 200\text{ms}$, kurva `cubic-bezier(0.16, 1, 0.3, 1)` hanya pada properti `transform` dan `opacity`).
- Setiap aksi krusial (persetujuan request, konfirmasi serah-terima, masuk waitlist, simulasi konflik konkurensi) memunculkan toast ringkas dan memperbarui daftar notifikasi serta tabel `loan_events` secara seketika.
- Setiap daftar/tabel memiliki kondisi **Populated**, **Empty State** dengan tombol aksi lanjutan, dan filter pencarian langsung.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Memulai dari Workspace Transaksi & State Machine + Pengalih Aktor**:
  - *Chosen Approach*: Menyediakan Pengalih Aktor (Guest / Raka / Nadia / Dimas / Admin) dan memusatkan tampilan awal pada alur peminjaman aktif beserta katalog yang terhubung langsung ke state machine.
  - *Why*: Aplikasi P2P tidak bisa diuji secara nyata jika hanya memiliki satu pengguna. Dengan pengalih aktor satu klik, pengguna dapat langsung mensimulasikan request dari Peminjam, persetujuan dari Pemilik, konfirmasi tatap muka dua arah, dan moderasi Admin dalam satu sesi tanpa login-logout berulang.
  - *Alternatives Considered*: Layar login statis per sesi. Ditolak karena memperlambat pengujian alur dua pihak pada tahap prototipe interaktif.

- **Decision 2 — Simulasi State Lokal Persisten (`localStorage`) + Mekanisme Locking Atomik**:
  - *Chosen Approach*: Membangun lapisan *domain engine* TypeScript terstruktur di sisi klien yang meniru kontrak layanan & aturan database Grand Design (validasi transisi state machine, pengecekan batas 3 pinjaman aktif, partial lock per eksemplar, dan jam simulasi).
  - *Why*: Sesuai pilihan pengguna untuk memulai dari frontend interaktif, pendekatan ini menjaga arsitektur kode tetap modular (siap disambungkan ke REST API Golang + Gin di masa depan) sekaligus memungkinkan pengujian aturan konkurensi dan cron overdue secara deterministik di browser.
  - *Alternatives Considered*: State komponen React biasa tanpa persisten atau tanpa lapisan service terpisah. Ditolak karena logika bisnis akan bercampur dengan UI dan hilang saat halaman dimuat ulang.

- **Decision 3 — Fokus MVP + Waitlist + Reputasi (Penundaan ISBN API & Review Dua Arah)**:
  - *Chosen Approach*: Memprioritaskan keutuhan alur pinjam, waitlist berurutan per eksemplar, dan audit reputasi otomatis (`+2` tepat waktu, `-5 - 1/hari` terlambat). Entitas `reviews` dan field `isbn` tetap hadir dalam struktur model data namun form input ISBN otomatis dan review dua arah tidak membebani antarmuka tahap awal.
  - *Why*: Menjaga ruang kerja tetap fokus dan terhindar dari kepadatan fitur (*overcrowding*) sambil mempertahankan kompatibilitas penuh dengan skema ERD pada dokumen Grand Design.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         WORKSPACE UI (React + Tailwind)                   │
│  ┌───────────────────┐  ┌──────────────────────┐  ┌────────────────────┐  │
│  │ Sidebar & Topbar  │  │  Core Lending Views  │  │  Catalog & Admin   │  │
│  │ · Navigasi Modul  │  │  · Pinjaman Aktif    │  │  · Katalog + Filter│  │
│  │ · Actor Switcher  │  │  · Request Masuk     │  │  │  · Daftar Eksemplar│  │
│  │ · Notification    │  │  · Detail & Audit    │  │  · Kelola Kategori │  │
│  │   Drawer          │  │  · Simulasi Sistem   │  │  · Reputasi & Log  │  └───────────────────┘  └──────────┬───────────┘  └─────────┬──────────┘  │
└────────────────────────────────────┼───────────────────────┼──────────────┘
                                     ▼                       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                 DOMAIN SERVICE & STATE MACHINE ENGINE (TS)                │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌───────────────────┐  │
│  │ Loan State Machine  │  │ Concurrency & Rule  │  │ Reputation & Cron │  │
│  │ · Validasi Transisi │  │ · Active Copy Lock  │  │ · Hitung Skor     │  │
│  │ · Dual Confirmation │  │ · Max 3 Pinjaman    │  │ · Deteksi Overdue │  │
│  │ · Audit loan_events │  │ · Waitlist FIFO     │  │ · Notifikasi Auto │  │
│  └──────────┬──────────┘  └──────────┬──────────┘  └─────────┬─────────┘  │
└─────────────┼────────────────────────┼───────────────────────┼────────────┘
              ▼                        ▼                       ▼
┌───────────────────────────────────────────────────────────────────────────┐
│               PERSISTENT LOCAL STORE (Seed Data + localStorage)           │
│   users · categories · books · book_copies · loans · loan_events ·        │
│   waitlists · reputation_events · notifications · simulated_clock         │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

Seluruh entitas diselaraskan dengan bagian 7 (ERD) dokumen Grand Design:
- **`users`**: `id`, `name`, `email`, `role` (`guest` | `member` | `admin`), `city`, `reputation_score` (awal `100`), `created_at`.
- **`categories`**: `id`, `name`.
- **`books`**: `id`, `isbn`, `title`, `author`, `cover_url` / visual sampul, `synopsis`, `category_id`.
- **`book_copies`**: `id`, `book_id`, `owner_id`, `holder_id`, `condition` (`Baru` | `Baik` | `Cukup`), `status` (`available` | `borrowed` | `unavailable`).
- **`loans`**: `id`, `copy_id`, `borrower_id`, `status` (`requested` | `approved` | `handed_over` | `returned` | `rejected` | `cancelled` | `overdue` | `disputed`), `requested_at`, `approved_at`, `owner_confirmed_at`, `borrower_confirmed_at`, `handed_over_at`, `due_date`, `returned_at`, `extended_count`, `extension_requested`, `reject_reason`.
- **`loan_events`**: `id`, `loan_id`, `actor_id`, `from_status`, `to_status`, `note`, `created_at`.
- **`waitlists`**: `id`, `copy_id`, `user_id`, `created_at`, `notified_at`.
- **`reputation_events`**: `id`, `user_id`, `loan_id`, `delta`, `reason`, `created_at`.
- **`notifications`**: `id`, `user_id`, `type`, `loan_id`, `message`, `read_at`, `created_at`.

### Interactive Component & State Mapping

- **Loan Workspace & State Machine Panel**:
  - Menampilkan daftar pinjaman terbagi menurut peran aktif (*Pinjaman Saya* sebagai Peminjam & *Permintaan Masuk* sebagai Pemilik) dengan filter status (`Semua`, `Requested`, `Approved`, `Handed Over`, `Overdue`, `Returned`).
  - Setiap baris/kartu menampilkan stepper state machine visual dan tombol aksi kontekstual yang hanya aktif sesuai hak akses aktor:
    - Pemilik pada `requested`: tombol **Setujui** atau **Tolak** (membuka dialog alasan penolakan).
    - Peminjam pada `requested` / `approved`: tombol **Batalkan** (`cancelled`).
    - Pemilik & Peminjam pada `approved`: tombol **Konfirmasi Serah-Terima** (mengisi timestamp pihak masing-masing; ketika keduanya terkonfirmasi, otomatis bertransisi ke `handed_over` dan mengubah `book_copies.status` ke `borrowed`).
    - Peminjam pada `handed_over` (`extended_count === 0`): tombol **Ajukan Perpanjangan (+7 Hari)**; Pemilik mendapat tombol **Setujui Perpanjangan**.
    - Pemilik pada `handed_over` atau `overdue`: tombol **Konfirmasi Pengembalian** (`returned`), memicu perhitungan skor reputasi, membebaskan `book_copies`, dan mengirim notifikasi ke anggota pertama di `waitlists`.
  - Klik **Detail & Audit Log** membuka drawer samping berisi riwayat lengkap `loan_events` beserta kalkulasi saran kompensasi jika `overdue`.

- **Katalog Buku & Pemilihan Eksemplar**:
  - Search bar judul/penulis/ISBN, filter kategori, filter ketersediaan, serta pagination sisi klien.
  - Memilih satu judul buku membuka daftar **Eksemplar Tersedia** dari berbagai pemilik (menampilkan kota, kondisi, status, skor reputasi pemilik, dan jumlah pengantre waitlist).
  - Tombol **Ajukan Pinjam** (jika `available` dan bukan milik sendiri) atau **Masuk Waitlist** (jika `borrowed`).

- **Koleksi Eksemplar Saya**:
  - Member dapat mendaftarkan eksemplar baru dari judul katalog yang ada, serta mengubah kondisi atau status ketersediaan (`available` / `unavailable`) selama tidak sedang dipinjam aktif.

- **Simulasi Sistem (Concurrency & Scheduler)**:
  - Tombol **Uji Request Ganda (Simulasi Konkurensi)**: Menjalankan N permintaan serentak dalam engine untuk satu eksemplar yang sama dan menampilkan log hasil eksekusi (1 permintaan berhasil mengunci eksemplar, permintaan lain ditolak oleh constraint `uq_active_loan_per_copy`).
  - Kontrol **Jam Simulasi (+1 Hari / +7 Hari / +15 Hari)** dan tombol **Jalankan Cron Overdue**: Memperlihatkan perubahan status otomatis `handed_over -> overdue` ketika tanggal simulasi melewati `due_date` serta memicu notifikasi pengingat jatuh tempo.

- **Panel Admin & Reputasi**:
  - Admin dapat menambah judul buku baru ke katalog, menambah kategori baru, dan melihat ringkasan transaksi serta buku terlambat komunitas.
  - Halaman **Reputasi & Notifikasi** menampilkan skor saat ini, rincian setiap `reputation_events`, dan daftar notifikasi pengguna aktif dengan fitur tandai sudah dibaca.
