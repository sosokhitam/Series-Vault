# SeriesVault

Tugas Besar Mata Kuliah Keamanan Perangkat Lunak — Program Studi Teknik Informatika, Institut Teknologi Sumatera.

Aplikasi web katalog dan watchlist serial pribadi. Pengguna dapat mencari serial, menyimpan watchlist, mengubah status tontonan, memberi rating dan catatan. Admin mengelola katalog dan impor data dari TVMaze.

## Anggota Kelompok

1. Agus Subekti — 123140104
2. Ahmat Prayoga Sembiring — 123140053
3. Angelica Putri — 124140131
4. Danar Prayogo — 123140015
5. Nasywa Putri Salsabila — 124140005

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript |
| Backend | Express 4, TypeScript, Zod, Helmet, express-rate-limit |
| Database & Auth | Supabase (cloud) |
| Container | Docker + Docker Compose |
| SAST | Semgrep (extension lokal; CI menyusul) |

## Struktur Repo

```
.
├─ docker-compose.yml          # development (web + api)
├─ docker-compose.prod.yml     # production-like
├─ backend/                    # Express API
│  ├─ src/
│  │  ├─ config/env.ts         # validasi environment
│  │  ├─ lib/supabase.ts       # client anon, admin, per-user
│  │  ├─ lib/session.ts        # cookie sesi HttpOnly
│  │  ├─ lib/audit.ts          # penulisan audit log
│  │  ├─ middleware/auth.ts    # requireAuth / requireAdmin
│  │  ├─ middleware/error.ts
│  │  ├─ middleware/origin.ts  # proteksi CSRF berbasis Origin
│  │  └─ routes/auth.ts
│  ├─ scripts/check-supabase.ts
│  ├─ scripts/check-rls.ts
│  ├─ scripts/create-admin.ts
│  ├─ .env.example
│  └─ Dockerfile
├─ frontend/                   # React + Vite
│  ├─ src/lib/api.ts
│  ├─ nginx.conf               # dipakai stage prod
│  └─ Dockerfile
└─ supabase/migrations/        # migrasi SQL (diterapkan manual oleh owner)
```

## Prasyarat

- Docker Desktop (Compose v2) — wajib, harus berjalan sebelum `docker compose up`.
- Git.
- Node.js 24 (opsional, hanya jika ingin menjalankan tanpa Docker).
- Akun Supabase + satu project cloud.

## Setup Pertama Kali

1. Clone repo:

   ```powershell
   git clone https://github.com/sosokhitam/Series-Vault.git
   cd Series-Vault
   ```

2. Buat file environment backend:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Lalu isi nilai asli. Minta `SUPABASE_ANON_KEY` dan `SUPABASE_SERVICE_ROLE_KEY` ke ketua lewat grup wa. **Jangan commit `backend/.env`.**

3. Jalankan:

   ```powershell
   docker compose up --build
   ```

4. Buka:
   - Frontend: http://localhost:5173
   - Health API: http://localhost:3000/api/health

   Jika halaman menampilkan `Supabase: unreachable`, kredensial di `backend/.env` belum benar.

5. Cek koneksi Supabase dari dalam container:

   ```powershell
   docker compose exec api npm run check:supabase
   ```

## Environment Backend

| Variabel | Keterangan |
| --- | --- |
| `NODE_ENV` | `development` / `test` / `production` |
| `PORT` | Port Express (default 3000) |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Key publik, aman untuk request user (dibatasi RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Rahasia**, bypass RLS, hanya di server |
| `SESSION_SECRET` | String acak panjang untuk menandatangani cookie sesi |
| `APP_ORIGIN` | Origin frontend yang diizinkan (CSRF), mis. `http://localhost:5173` |
| `COOKIE_SECURE` | `true` hanya saat HTTPS/production |

Frontend **tidak memiliki `.env`** dan tidak pernah memegang key Supabase. Semua akses lewat Express (`/api`). Di development, Vite mem-proxy `/api` ke service `api`; di production, Nginx melakukan hal yang sama.

## Perintah

Backend (dari `backend/`):

```powershell
npm run dev            # tsx watch
npm run typecheck
npm run build
npm start              # jalankan hasil build
npm run check:supabase
npm run check:rls
npm run create:admin -- <username> <password>
```

Frontend (dari `frontend/`):

```powershell
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Setelah `git pull`

1. `git pull origin main`
2. Jika `package-lock.json` berubah: `docker compose up --build`
3. Jika `backend/.env.example` bertambah variabel: update `backend/.env`
4. Jika ada migrasi baru: minta owner memastikan sudah diterapkan ke cloud (lihat bagian Supabase)
5. Jalankan `docker compose up` jika container sudah ada

## Supabase

Project cloud dipakai bersama oleh seluruh tim, sehingga anggota **tidak perlu membuat tabel sendiri**. Project saat ini berada di region **Tokyo (`ap-northeast-1`)**.

Saat membuat project: centang **Enable Data API** dan **Enable automatic RLS**, tetapi **jangan** centang **Automatically expose new tables** — grant diatur eksplisit di migrasi (least privilege). Karena auto-expose mati, tabel baru di masa depan wajib diberi `grant` sendiri di migrasi.

- Owner memegang DB password dan access token; anggota hanya memakai URL + anon key + service role key.
- Kredensial owner disimpan di `supabase/.env.local` (sudah di-gitignore), bukan di `backend/.env`.
- Muat kredensial lalu terapkan migrasi (Supabase CLI 3.x):

  ```powershell
  Get-Content supabase\.env.local | ForEach-Object {
    if ($_ -match '^([A-Z_]+)=(.*)$') { Set-Item -Path "Env:$($matches[1])" -Value $matches[2] }
  }
  supabase link --project-ref $env:SUPABASE_PROJECT_REF
  supabase db push --remote --yes
  ```

  `--remote` wajib di CLI 3.x untuk menargetkan project cloud; `--yes` melewati konfirmasi. `supabase login` tidak perlu jika `SUPABASE_ACCESS_TOKEN` sudah diisi. Backend tidak membaca file ini.
- `db push` memakai `SUPABASE_DB_PASSWORD` lewat koneksi langsung, bukan key API.
- Aturan: file migrasi bersifat append-only (jangan edit yang sudah diterapkan), dan jangan mengubah skema lewat dashboard agar tidak terjadi drift. Jangan menempel SQL manual lewat SQL Editor karena riwayat migrasi tidak tercatat dan `db push` berikutnya bisa bentrok.
- RLS aktif untuk semua tabel. `service_role` hanya boleh ada di `backend/.env` dan environment server, bukan di frontend.
- Dashboard baru menampilkan key format `sb_publishable_...` / `sb_secret_...`: gunakan publishable sebagai `SUPABASE_ANON_KEY` dan secret sebagai `SUPABASE_SERVICE_ROLE_KEY`.

### Skema Awal

- `profiles` — id mengikuti `auth.users`, `username` unik, `role` (`user`/`admin`), `is_active`.
- `series`, `genres`, `series_genres` — katalog publik (baca untuk anon, tulis hanya admin).
- `watchlist` — `user_id`, `series_id`, status, rating 1–5, catatan; unik per user+series.
- `audit_log` — append-only, hanya admin yang bisa membaca.

RLS memastikan user hanya bisa menyentuh `watchlist` miliknya; admin dicek lewat fungsi `public.is_admin()`.

## Autentikasi

- Supabase Auth menerbitkan JWT (`access_token` + `refresh_token`).
- Express menyimpan keduanya di cookie **HttpOnly + SameSite=Lax + signed** (`sv_session`). Frontend tidak pernah melihat token.
- Login memakai username; backend memetakan ke email internal `username@seriesvault.local` (Supabase Auth mewajibkan email).
- Jika access token kedaluwarsa, middleware otomatis me-refresh dan memperbarui cookie; jika refresh gagal, cookie dihapus.
- Login dibatasi 5 percobaan gagal per menit per username+IP → `429`, dan dicatat di `audit_log`.
- Registrasi dibatasi 5 permintaan per menit per IP → `429`.
- Semua request yang mengubah data wajib berasal dari `APP_ORIGIN` (proteksi CSRF).
- Token sesi tidak pernah dikirim ke frontend dan cookie tidak dapat dibaca JavaScript (`HttpOnly`).
- Error handler tidak mencatat body request, sehingga password tidak bocor ke log saat JSON invalid.

Endpoint:

| Method | Path | Keterangan |
| --- | --- | --- |
| POST | `/api/auth/register` | `{ username, password }` |
| POST | `/api/auth/login` | `{ username, password }`, set cookie sesi |
| POST | `/api/auth/logout` | hapus cookie + revoke sesi |
| GET | `/api/auth/me` | profil dari cookie |

Akun admin dibuat lewat CLI, bukan registrasi publik:

```powershell
docker compose exec api npm run create:admin -- admin_vault "PasswordKuat123"
```

## Verifikasi Keamanan

Jalankan dari `backend/`:

```powershell
npm run check:supabase
npm run check:rls
```

`check:rls` membuat dua user sementara, lalu memastikan:

- user hanya melihat profil sendiri;
- user tidak bisa mengubah profil atau menulis watchlist user lain;
- user tidak bisa menaikkan role sendiri menjadi admin;
- user hanya melihat watchlist miliknya;
- anon tidak bisa membaca `profiles`;
- anon tetap bisa membaca katalog `series`.

Setelah selesai, user dan data uji dihapus otomatis. Semua harus `PASS`.

Pemeriksaan manual lain:

```powershell
# 6 percobaan login gagal: 5x401 lalu 429
# 6 request registrasi: 5x400 lalu 429
git check-ignore -v backend/.env supabase/.env.local
```

Hasil terakhir: seluruh pemeriksaan RLS PASS, rate limit berfungsi, tidak ada secret di file yang di-commit.

## Docker

- Development (default): `docker compose up --build` — hot reload aktif, source di-bind mount (`CHOKIDAR_USEPOLLING=true` untuk Windows).
- Production-like: `docker compose -f docker-compose.prod.yml up --build` — frontend disajikan Nginx di http://localhost:8080 dan mem-proxy `/api` ke Express.
- Catatan: mode prod memaksa `COOKIE_SECURE=true`, jadi cookie hanya dikirim lewat HTTPS. Untuk uji prod lokal via `http://localhost:8080`, set `COOKIE_SECURE: "false"` sementara atau pasang TLS.
- `node_modules` disimpan di named volume agar tidak lambat di Windows. Jika dependency berubah dan build terasa aneh:

  ```powershell
  docker compose down -v
  docker compose up --build
  ```

  `-v` aman di sini karena database ada di Supabase cloud; yang terhapus hanya volume dependency.

## Troubleshooting

- **`failed to connect to the docker API`** — Docker Desktop belum berjalan. Nyalakan lalu ulangi.
- **Port 3000/5173 terpakai** — hentikan proses lain atau ubah mapping port di `docker-compose.yml`.
- **Perubahan kode tidak terlihat** — pastikan container hidup; di Windows polling sudah diaktifkan lewat `CHOKIDAR_USEPOLLING=true` untuk Vite dan API.
- **Supabase `unreachable`** — cek URL/key, koneksi internet, dan status project (free tier bisa pause setelah idle).
- **`SUPABASE_URL` salah** — harus `https://<project-ref>.supabase.co`, bukan URL dashboard (`https://supabase.com/dashboard/...`).
- **`Forbidden use of secret API key in browser`** — secret key memang ditolak jika dipakai dari browser/PowerShell. Gunakan hanya dari server (Node/Express).
- **`db push` tidak mengubah apa pun di CLI 3.x** — tambahkan `--remote` (default-nya database lokal).

## Status

- Setup repo, frontend, backend, koneksi Supabase, Docker. Selesai dan terverifikasi.
- Skema awal + RLS + autentikasi cookie HttpOnly. Selesai.
- Akun admin dibuat via CLI. Selesai.
- Pemeriksaan RLS, rate limit, dan kebocoran secret. Lulus.
- Berikutnya: CRUD katalog admin, watchlist user, impor TVMaze, halaman katalog.
- CI (Semgrep, test, migrasi) direncanakan sebelum Minggu 3 sesuai jadwal proposal.
