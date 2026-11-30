# PustakaTetangga backend

REST API untuk aplikasi pinjam buku P2P. Dibangun dengan Go, Gin, PostgreSQL, JWT dan bcrypt. Alur mengikuti domain frontend: permintaan pinjam, persetujuan/penolakan, serah-terima dua pihak, perpanjangan satu kali, pengembalian, waitlist FIFO, audit event dan reputasi otomatis.

## Menjalankan

Persyaratan: Go 1.25+ dan PostgreSQL 14+.

```powershell
go mod download
go run .\cmd\api
```

Salin `.env.example` menjadi `.env`, lalu isi password PostgreSQL dan ganti `JWT_SECRET` dengan nilai acak minimal 32 karakter. Aplikasi memuat `.env` saat startup; environment variable yang sudah disetel akan mengoverride nilai dari file. File `.env` diabaikan Git. Server menerapkan skema SQL embedded saat startup. Database harus tersedia dan user PostgreSQL memiliki izin membuat tabel/index.

Konfigurasi dibaca dari environment:

| Variable | Default | Keterangan |
|---|---|---|
| `APP_ENV` | `development` | Gunakan `production` untuk Gin release mode |
| `HTTP_ADDR` | `PORT` atau `:8080` | Alamat HTTP; `HTTP_ADDR` mengoverride `PORT` |
| `DATABASE_URL` | — | PostgreSQL DSN, wajib |
| `JWT_SECRET` | — | Kunci HMAC minimal 32 karakter, wajib |
| `CRON_SECRET` | — | Bearer secret minimal 32 karakter, wajib jika scheduler eksternal |
| `JWT_TTL` | `24h` | Masa berlaku access token |
| `CORS_ORIGINS` | `http://localhost:3000` | Daftar origin dipisahkan koma |
| `OVERDUE_INTERVAL` | `1h` | Frekuensi scheduler due/overdue |
| `OVERDUE_SCHEDULER` | `process` | `process` untuk ticker lokal atau `external` untuk scheduler platform |
| `R2_ACCOUNT_ID` | — | Cloudflare Account ID untuk endpoint S3-compatible |
| `R2_ACCESS_KEY_ID` | — | Access Key ID token R2 |
| `R2_SECRET_ACCESS_KEY` | — | Secret Access Key token R2 |
| `R2_BUCKET` | — | Nama bucket cover |
| `R2_PUBLIC_BASE_URL` | — | URL publik bucket, misalnya URL Public Development (`https://pub-....r2.dev`) |

Saat `APP_ENV=production`, semua variabel R2 wajib diisi. Di development, bila R2 belum dikonfigurasi, data URI cover tetap memakai perilaku lama dan tersimpan di PostgreSQL.

Alternatifnya, set environment variable langsung di PowerShell:

```powershell
$env:DATABASE_URL = "postgres://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/pustaka_tetangga?sslmode=disable"
$env:JWT_SECRET = "ganti-dengan-secret-random-minimal-32-karakter"
go run .\cmd\api
```

## Endpoint utama

Semua payload sukses dibungkus dalam `{ "data": ... }`; error berbentuk `{ "error": { "code": "...", "message": "..." } }`.

Login dibatasi hingga 5 percobaan per menit per alamat IP, dan registrasi 3 percobaan per menit. Respons limit memakai HTTP `429` dan header `Retry-After`. Pembatasan disimpan dalam memori per proses dan menggunakan alamat koneksi langsung, bukan header proxy; untuk deployment multi-instance atau di belakang reverse proxy, terapkan pembatasan bersama di gateway/load balancer.

| Method | Path | Akses |
|---|---|---|
| `GET` | `/health` | Publik |
| `POST` | `/api/v1/auth/register` | Publik; `name,email,password,city` |
| `POST` | `/api/v1/auth/login` | Publik; menghasilkan JWT |
| `GET` | `/api/v1/auth/me` | Login |
| `GET` | `/api/v1/categories` | Publik |
| `GET` | `/api/v1/covers/:filename` | Publik; proxy gambar dari R2, cache satu tahun |
| `GET` | `/api/v1/books?q=&category_id=&availability=&page=&page_size=` | Publik |
| `GET` | `/api/v1/books/:id` | Publik |
| `GET` | `/api/v1/copies?book_id=&owner_id=&status=` | Publik |
| `POST` | `/api/v1/copies` | Login; `book_id` untuk judul katalog atau metadata `title,author,category_id,isbn,synopsis,cover_url` untuk judul baru, plus `condition,notes` |
| `PATCH/DELETE` | `/api/v1/copies/:id` | Pemilik |
| `POST` | `/api/v1/loans` | Login; `copy_id,duration_days` |
| `GET` | `/api/v1/loans?status=` | Login; pinjaman yang melibatkan pengguna |
| `GET` | `/api/v1/loans/:id` | Pemilik/peminjam; termasuk audit events |
| `POST` | `/api/v1/loans/:id/approve` | Pemilik |
| `POST` | `/api/v1/loans/:id/reject` | Pemilik; `reason` wajib |
| `POST` | `/api/v1/loans/:id/cancel` | Peminjam |
| `POST` | `/api/v1/loans/:id/handover/confirm` | Pemilik/peminjam |
| `POST` | `/api/v1/loans/:id/extension` | Peminjam |
| `POST` | `/api/v1/loans/:id/extension/resolve` | Pemilik; `approve` boolean |
| `POST` | `/api/v1/loans/:id/return` | Pemilik |
| `POST/DELETE` | `/api/v1/copies/:id/waitlist` | Login |
| `GET` | `/api/v1/copies/:id/waitlist` | Login; posisi pengguna dan jumlah antrean |
| `GET` | `/api/v1/notifications?unread=true` | Login |
| `PATCH` | `/api/v1/notifications/:id/read` | Login |
| `POST` | `/api/v1/notifications/read-all` | Login |
| `GET` | `/api/v1/me/reputation/events` | Login |
| `GET` | `/api/v1/internal/cron/overdue` | Internal; `Authorization: Bearer <CRON_SECRET>` |
| `POST` | `/api/v1/admin/categories`, `/api/v1/admin/books` | Admin |
| `GET` | `/api/v1/admin/loans` | Admin; pantauan seluruh transaksi |
| `GET` | `/api/v1/admin/summary` | Admin |
| `POST` | `/api/v1/admin/jobs/overdue` | Admin; jalankan job manual |

Untuk endpoint terlindungi, kirim `Authorization: Bearer <access_token>`. Akun pertama terdaftar mendapat role `member`. Untuk membuat admin pertama, register akun melalui API lalu ubah rolenya lewat koneksi administratif database; login ulang agar JWT memuat role terbaru:

```powershell
psql $env:DATABASE_URL -c "UPDATE users SET role='admin' WHERE email='admin@contoh.id'"
```

## Integritas domain

- Pinjaman aktif per eksemplar dijaga oleh partial unique index PostgreSQL. Pembuatan request mengunci row peminjam dan eksemplar, sehingga batas maksimum tiga pinjaman aktif juga aman terhadap request bersamaan.
- Aksi transisi pinjaman, audit event, notifikasi dan reputasi ditulis dalam transaksi SQL yang sama.
- Konfirmasi serah-terima dari kedua pihak memulai masa pinjam dan due date.
- Pengembalian mencatat `+2` tepat waktu, atau `-5 - jumlah hari terlambat`; waitlist memberi notifikasi ke antrean pertama.
- Scheduler otomatis memindahkan loan lewat jatuh tempo menjadi `overdue` dan mengirim pengingat saat jatuh tempo tinggal maksimal dua hari. Endpoint admin job tersedia untuk operasi manual.
- Endpoint scheduler eksternal hanya menerima bearer secret `CRON_SECRET`; secret kosong atau tidak cocok ditolak.
- Waktu bersumber dari server UTC; simulasi actor switcher dan simulated clock tetap menjadi tanggung jawab frontend.
- Kategori awal mengikuti kategori seed frontend. Member dapat mendaftarkan eksemplar untuk judul katalog atau membuat judul baru beserta eksemplar secara atomik.
- Ukuran body HTTP dibatasi 5 MiB; cover baru menerima URL HTTP(S) atau data URI gambar JPEG/PNG/WebP/GIF hingga 4 MiB hasil decode.
- Data URI cover yang dikirim saat membuat buku/eksemplar diunggah ke Cloudflare R2; PostgreSQL hanya menyimpan URL publiknya. URL eksternal yang sudah ada tetap digunakan. Data URI lama di database tidak dimigrasikan otomatis.
- Frontend mengarahkan cover `r2.dev` melalui endpoint `/api/v1/covers/:filename`; backend mengambil object dari R2 dan mengirimkannya dengan cache header, sehingga browser tidak perlu membuka hostname `r2.dev` secara langsung.
- Log terstruktur HTTP mencatat method, route, status, dan durasi; error 5xx juga mencatat penyebab internal tanpa mencatat body request. Scheduler mencatat durasi, hasil, dan error tiap eksekusi.

## Pengembangan

```powershell
gofmt -w .\cmd .\internal
go test ./...
go vet ./...
```

Frontend saat ini masih menggunakan state lokal; integrasi ke REST API dapat dilakukan terpisah dengan base URL `/api/v1`.
Checklist setup, integrasi, pengujian end-to-end, dan rilis ada di [implementation_checklist.md](./implementation_checklist.md).

## Backup, restore, dan production

Backup custom-format dapat dibuat dari `DATABASE_URL` di environment atau `backend\.env`. File disimpan di `backend\backups`, yang diabaikan Git:

```powershell
$backup = .\scripts\backup-postgres.ps1
```

Simpan backup di lokasi terbatas akses, terenkripsi, dan terpisah dari server database; jadwalkan backup dan kebijakan retensi melalui platform deployment. Untuk uji restore, siapkan database baru yang kosong lalu konfirmasi nama database target secara eksplisit:

```powershell
.\scripts\restore-postgres.ps1 `
  -BackupFile $backup `
  -TargetDatabaseUrl $env:RESTORE_DATABASE_URL `
  -ConfirmTargetDatabase "pustaka_restore"
```

Restore menolak database yang memiliki objek aplikasi dan berjalan dalam satu transaksi; script tidak menghapus isi database target. Pastikan backup dan restore menggunakan versi `pg_dump`/`pg_restore` yang kompatibel.

API melayani HTTP. Di production, letakkan di belakang reverse proxy/load balancer yang menyediakan TLS, paksa HTTPS, batasi akses langsung ke port API, dan gunakan koneksi PostgreSQL dengan verifikasi TLS (`sslmode=verify-full` bila CA dan hostname tersedia). Set `APP_ENV=production`, `CORS_ORIGINS` ke origin frontend yang tepat, serta simpan `DATABASE_URL` dan `JWT_SECRET` di secret manager platform—jangan di image/container atau repository.

Rotasi `JWT_SECRET` saat ini membatalkan token yang sudah terbit; jadwalkan rotasi dan minta pengguna login kembali setelah deployment. Staging perlu diuji dengan domain, origin CORS, TLS, dan database staging tersendiri sebelum production.

## Deploy ke Vercel + Neon

Project ini menyertakan [vercel.json](./vercel.json) dan memakai Go server runtime Vercel. Buat project Vercel dengan **Root Directory** `backend`; runtime membaca versi Go dari `go.mod` dan server memakai `PORT` yang disediakan platform. Jadwal Cron memanggil job overdue sekali sehari pukul 00:00 UTC melalui `GET /api/v1/internal/cron/overdue`, sesuai batas akun Vercel Hobby. Karena itu, perubahan status overdue dan pengingat dapat terlambat hingga sekitar 24 jam; jadwal harian ini juga berjalan pukul 07:00 WIB.

Tambahkan environment variables pada Vercel (Production dan Preview sesuai kebutuhan):

- `APP_ENV=production`
- `DATABASE_URL`: connection string **pooled** dari Neon dengan `sslmode=require`. Ambil connection string dari Neon, jangan masukkan kredensial ke repository.
- `JWT_SECRET`: nilai acak minimal 32 karakter.
- `CRON_SECRET`: secret acak minimal 32 karakter; Vercel Cron mengirimkannya sebagai `Authorization: Bearer <CRON_SECRET>`.
- `OVERDUE_SCHEDULER=external` agar ticker per proses tidak ikut berjalan.
- `CORS_ORIGINS`: origin frontend yang tepat, tanpa slash di akhir.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, dan `R2_PUBLIC_BASE_URL` untuk mengaktifkan penyimpanan cover.

`CRON_SECRET` wajib saat mode external; request tanpa bearer secret yang cocok ditolak. Jangan mengaktifkan mode external sebelum secret tersedia di environment Vercel. Cron menggunakan UTC dan berjalan pada deployment production; untuk Preview/staging, uji endpoint secara manual dengan header bearer dan database Neon terpisah sebelum mengarahkan frontend production.

Buat token R2 dengan izin **Object Read & Write** terbatas pada bucket cover. Masukkan Access Key ID dan Secret Access Key langsung sebagai environment variables rahasia Vercel; jangan kirim lewat chat, jangan gunakan variabel `VITE_*`, dan jangan commit ke repository. Set `R2_PUBLIC_BASE_URL` ke Public Development URL bucket yang sudah diaktifkan.

Saat frontend memakai backend API, gambar dari `r2.dev` disajikan lewat backend Vercel untuk menghindari masalah akses DNS dari browser. Proxy memakai cache satu tahun untuk object dengan UUID. Setiap cache miss tetap memakai invocation dan bandwidth Vercel; pantau pemakaian bila trafik meningkat.

Untuk memindahkan cover lama, siapkan variabel backend yang diwajibkan (termasuk `DATABASE_URL` dan `JWT_SECRET`) serta kelima variabel R2 di environment lokal backend atau `.env` yang tidak di-commit, lalu jalankan dari folder `backend`:

```powershell
go run .\cmd\migrate-covers
```

Perintah ini hanya memilih cover data URI, memperbarui URL database setelah upload berhasil, dan aman dijalankan ulang jika sebagian proses terhenti. Pengurangan ukuran yang terlihat di Neon mungkin tertunda karena PostgreSQL perlu mereklamasi ruang setelah update. Public Development URL cocok untuk pengujian; untuk penggunaan produksi jangka panjang, pertimbangkan custom domain R2.
