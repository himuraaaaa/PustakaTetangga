<div align="center">
  <img src="frontend/src/assets/images/hero_reading_shelf_1795949971128.jpg" alt="Suasana membaca di ruang komunitas PustakaTetangga" width="960" />

  <h1>PustakaTetangga</h1>
  <p><strong>Pinjam buku dari tetangga. Bagikan cerita, bukan cuma koleksi.</strong></p>
  <p>
    <a href="https://frontend-psi-five-79.vercel.app/">Buka Demo</a>
    ·
    <a href="backend/README.md">Dokumentasi Backend</a>
    ·
    <a href="frontend/README.md">Dokumentasi Frontend</a>
  </p>
</div>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Go" src="https://img.shields.io/badge/Go-1.25-00ADD8?logo=go&logoColor=white" />
  <img alt="Gin" src="https://img.shields.io/badge/Gin-HTTP%20API-008ECF" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white" />
</p>

## Tentang proyek

PustakaTetangga adalah aplikasi peminjaman buku **peer-to-peer** yang membantu pembaca berbagi koleksi dengan komunitas di sekitarnya. Aplikasi ini merancang seluruh perjalanan peminjaman—mulai dari menemukan buku, mengajukan pinjaman, menyepakati serah-terima, sampai mengembalikan buku—dengan status dan aktivitas yang transparan.

Demo mendukung simulator lokal di browser. Integrasi REST API Go tersedia untuk menjalankan aplikasi dengan autentikasi dan data PostgreSQL.

## Fitur utama

- **Jelajahi katalog** — cari dan filter buku, lihat detail, kondisi eksemplar, serta profil pemilik.
- **Kelola koleksi** — daftarkan buku yang ingin dipinjamkan, kelola ketersediaannya, dan unggah sampul yang otomatis di-resize serta dikonversi ke WebP.
- **Alur pinjam yang jelas** — request, persetujuan atau penolakan, konfirmasi serah-terima oleh kedua pihak, perpanjangan, dan pengembalian.
- **Waitlist dan notifikasi** — antrean FIFO untuk buku yang sedang dipinjam, dengan pemberitahuan saat tersedia.
- **Reputasi komunitas** — riwayat aktivitas dan perubahan reputasi terkait transaksi.
- **Administrasi katalog** — kelola kategori dan buku, serta pantau transaksi komunitas.
- **Pengalaman demo** — mulai sebagai tamu; simulator tetap dapat digunakan tanpa API.

## Cara kerja

```mermaid
flowchart LR
    Browser["React + TypeScript"]
    API["Go + Gin REST API"]
    Services["Auth · Catalog · Lending"]
    Repositories["Repository / PostgreSQL adapter"]
    Database[("PostgreSQL")]
    ObjectStorage[("Cloudflare R2")]

    Browser -->|"JSON + cover requests · /api/v1"| API
    API --> Services --> Repositories --> Database
    API -->|"Cover uploads"| ObjectStorage
```

Backend disusun per tanggung jawab: model domain, service, kontrak repository, adapter PostgreSQL, dan HTTP API. Aturan transaksi penting—seperti mencegah peminjaman ganda, mencatat audit event, notifikasi, dan reputasi—dijalankan secara atomik di PostgreSQL.

## Teknologi

| Area | Teknologi |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Firebase Authentication |
| Backend | Go 1.25, Gin, Firebase ID-token verification, JWT API sessions |
| Database | PostgreSQL 14+, pgx |
| Object storage | Cloudflare R2 untuk cover buku |
| Deployment target | Vercel untuk frontend/backend, Neon untuk PostgreSQL |

## Menjalankan secara lokal

Persyaratan: Node.js 22.12+ dan Go 1.25+. Untuk mode backend, siapkan PostgreSQL 14+.

### 1. Jalankan backend

Di PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
```

Isi `DATABASE_URL`, `JWT_SECRET`, dan `FIREBASE_PROJECT_ID` di `backend\.env`, lalu jalankan:

```powershell
go run .\cmd\api
```

Skema database diterapkan saat backend mulai. Detail variabel konfigurasi dan endpoint tersedia di [backend/README.md](backend/README.md).

### 2. Jalankan frontend

Buka terminal baru:

```powershell
cd frontend
npm ci
npm run dev
```

Frontend berjalan di `http://localhost:3000`. Untuk memakai simulator, biarkan `VITE_API_BASE_URL` tidak disetel. Untuk menghubungkan frontend ke backend lokal, set sebelum menjalankan Vite:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:8080/api/v1"
npm run dev
```

Saat menggunakan API, backend `CORS_ORIGINS` harus memuat origin frontend, secara default `http://localhost:3000`.

Untuk mode backend, aktifkan provider **Email/Password** dan **Google** di Firebase Authentication. Tambahkan `localhost` ke Authorized domains, lalu isi empat variabel `VITE_FIREBASE_*` dari konfigurasi aplikasi Web Firebase di environment frontend. Nilai Firebase Web config bersifat publik; backend hanya memerlukan `FIREBASE_PROJECT_ID`, tanpa service-account key. Verifikasi email dan reset password dikirim sebagai tautan oleh Firebase (bukan OTP).

## Pengujian

```powershell
# Backend — jalankan dari folder backend
go test -race ./...
go vet ./...
go build ./...

# Frontend — jalankan dari folder frontend
npm run lint
npm run build
```

## Deployment

Demo frontend tersedia di [frontend-psi-five-79.vercel.app](https://frontend-psi-five-79.vercel.app/). Untuk mode API, set `VITE_API_BASE_URL` ke URL backend lengkap dengan `/api/v1`, misalnya `https://<domain-backend>/api/v1`, dan set empat variabel `VITE_FIREBASE_*`, lalu redeploy frontend. Tambahkan domain Vercel frontend ke Authorized domains Firebase, dan set `FIREBASE_PROJECT_ID` di environment backend sebelum deploy.

Panduan setup Vercel + Neon + R2, variabel environment, backup/restore, dan batas Cron Hobby ada di [backend/README.md](backend/README.md). Jangan commit `.env` atau memasukkan kredensial database/storage ke variabel frontend `VITE_*`.
