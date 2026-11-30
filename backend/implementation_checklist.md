# Checklist Implementasi Backend PustakaTetangga

Status: fondasi backend dan alur Firebase Auth sudah diimplementasikan; build/test Go dan frontend lulus. Setup Firebase Console, pengujian tautan email live, dan validasi migrasi pada database deployment masih perlu dilakukan.

## 1. Setup lokal

- [x] Pastikan PostgreSQL 14+ berjalan dan database `pustaka_tetangga` tersedia.
- [x] Isi `DATABASE_URL` di file lokal `backend\.env`; sesuaikan `HTTP_ADDR` dan `CORS_ORIGINS` bila perlu.
- [x] Generate `JWT_SECRET` acak dan simpan hanya di `backend\.env` lokal.
- [x] Jalankan API; migrasi PostgreSQL dan enam kategori awal berhasil dibuat.
- [x] Verifikasi health endpoint dan `GET /api/v1/categories` berhasil membaca data dari PostgreSQL.
- [x] Buat empat akun member demo dan satu akun admin; verifikasi login serta pembatasan akses admin/member.

## 2. Integrasi frontend

- [x] Tambahkan base URL API yang dapat dikonfigurasi lewat `VITE_API_BASE_URL`; simulator tetap menjadi mode default.
- [x] Buat satu API client terpusat untuk bearer token, format `{ data }`, dan format error API.
- [x] Hubungkan login dan registrasi backend ke Firebase Auth; actor switcher simulasi tidak digunakan pada mode backend.
- [x] Tambahkan Google Sign-In, verifikasi email wajib, dan reset password melalui tautan Firebase (bukan OTP).
- [x] Verifikasi Firebase ID token di backend sebelum menerbitkan JWT API; rate-limit endpoint token exchange.
- [x] Pertahankan akun/riwayat lama dengan pencocokan email terverifikasi; migrasi menghapus hash password lokal.
- [ ] Backup database sebelum deployment migrasi auth; password lama tidak dapat dipakai setelah cutover.
- [ ] Aktifkan provider Email/Password dan Google di Firebase, lalu isi konfigurasi frontend `VITE_FIREBASE_*` dan backend `FIREBASE_PROJECT_ID`.
- [ ] Tambahkan localhost dan domain Vercel frontend ke Firebase Authorized domains.
- [ ] Uji daftar, verifikasi email, Google Sign-In, reset password, dan penautan akun lama pada staging sebelum production.
- [x] Hubungkan katalog, kategori, eksemplar, profil pemilik, pencarian/filter di sisi aplikasi, dan pemuatan seluruh halaman katalog.
- [x] Hubungkan workspace pinjaman ke endpoint list/detail dan aksi approve, reject, cancel, konfirmasi serah-terima, perpanjangan, serta return.
- [x] Hubungkan waitlist, notifikasi, reputasi, dan halaman admin; tambahkan endpoint admin untuk pantauan transaksi komunitas.
- [x] Nonaktifkan localStorage sebagai sumber state transaksi saat backend aktif; simulator tetap tersedia saat `VITE_API_BASE_URL` kosong.
- [x] Gunakan aturan durasi backend (3–30 hari, default 14), batas maksimum pinjaman dan perpanjangan; state memakai waktu aktual backend.

## 3. Data dan alur end-to-end

- [x] Isi katalog dan koleksi awal melalui endpoint admin/member; verifikasi cover URL atau data URI gambar.
- [x] Jalankan alur request → approve → konfirmasi pemilik → konfirmasi peminjam; pastikan due date baru dimulai setelah konfirmasi kedua.
- [x] Uji reject dengan alasan dan cancel sebelum serah-terima.
- [x] Verifikasi event serta notifikasi untuk reject dan cancel.
- [x] Uji dua request bersamaan untuk eksemplar yang sama; hanya satu boleh sukses.
- [x] Uji batas tiga pinjaman aktif per peminjam; request keempat ditolak.
- [x] Uji join waitlist, return, notifikasi FIFO untuk penunggu pertama, dan ketersediaan eksemplar setelah return.
- [x] Uji persetujuan perpanjangan menambah 7 hari dan perpanjangan kedua ditolak.
- [x] Uji penolakan perpanjangan dan pastikan due date tidak berubah.
- [x] Uji pengembalian tepat waktu (`+2`) dan verifikasi event reputasi.
- [x] Uji pengembalian terlambat (`-5 - jumlah hari terlambat`) dan konsistensi event reputasi.
- [x] Integration test memverifikasi overdue scheduler, notifikasi dua pihak, reminder due-soon, dan idempotensi.
- [x] Uji endpoint HTTP job admin; integration test PostgreSQL memverifikasi transisi overdue dan reminder.
- [x] Verifikasi member ditolak mengakses endpoint admin.
- [x] Uji borrower/owner dapat melihat detail loan dan member lain ditolak.
- [x] Uji endpoint approve: hanya pemilik eksemplar yang dapat menyetujui; peminjam/member lain ditolak.

## 4. Validasi dan kesiapan rilis

- [x] Implementasi API modular, model PostgreSQL, JWT/bcrypt, transaksi domain, migration, dan scheduler.
- [x] `go test -race ./...`, `go vet ./...`, dan `go build ./...` lulus.
- [x] Jalankan integration test terhadap PostgreSQL sungguhan untuk lifecycle loan, perpanjangan, return, scheduler, konkurensi request, dan batas pinjaman.
- [x] Verifikasi migrasi dari database PostgreSQL kosong serta pembukaan ulang secara idempotent.
- [x] Tambahkan integration test otomatis untuk lifecycle loan.
- [x] Tambahkan tes HTTP otomatis untuk otorisasi detail loan dan pemanggilan endpoint job admin.
- [x] Tambahkan rate limiting per IP untuk login/register serta observability terstruktur untuk HTTP errors dan job scheduler.
- [x] Tambahkan script backup/restore PostgreSQL dan verifikasi restore ke database sementara yang kosong.
- [x] Siapkan konfigurasi Vercel Go runtime, dukungan `PORT`, scheduler eksternal, dan endpoint Cron ber-secret; tes autentikasi lokal lulus.
- [ ] Jadwalkan backup terenkripsi/offsite, retention, dan pemantauan keberhasilannya di platform deployment.
- [ ] Konfigurasikan TLS di reverse proxy/load balancer serta koneksi PostgreSQL production.
- [ ] Tentukan prosedur rotasi secret dan konfigurasi deployment pada secret manager platform.
- [ ] Buat project Vercel, atur Root Directory `backend`, dan hubungkan Neon dengan pooled `DATABASE_URL` production.
- [x] Jalankan build/lint frontend setelah integrasi.
- [ ] Lakukan smoke test seluruh alur di staging sebelum production.

## Kriteria selesai

- Seluruh alur utama di bagian 3 lolos melalui UI yang memakai API, bukan state transaksi lokal.
- Tidak ada request pinjam ganda atau pelampauan batas pinjaman pada pengujian konkurensi.
- [x] Migrasi dapat dijalankan di database kosong; seluruh pengujian backend dan frontend lulus.
- Deployment memakai secret non-default, TLS, backup aktif, dan konfigurasi production yang terverifikasi.
