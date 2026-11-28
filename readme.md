# SeriesVault

Tugas Besar Mata Kuliah Keamanan Perangkat Lunak — Program Studi Teknik Informatika, Institut Teknologi Sumatera.

Aplikasi web katalog film & serial dengan autentikasi mandiri, pemisahan role Admin/User, katalog publik, watchlist pribadi, rating, dan review.

> Baru pertama kali menjalankan project? Ikuti panduan langkah demi langkah yang lebih ramah pemula di **[PANDUAN-SETUP.md](PANDUAN-SETUP.md)**.

## Anggota Kelompok

1. Agus Subekti — 123140104
2. Ahmat Prayoga Sembiring — 123140053
3. Angelica Putri — 124140131
4. Danar Prayogo — 123140015
5. Nasywa Putri Salsabila — 124140005

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, TypeScript |
| Backend | Express 4, TypeScript, Zod, Helmet, express-rate-limit |
| Autentikasi | Mandiri di Express: bcrypt (cost 12), express-session + PostgreSQL |
| Database | PostgreSQL (Supabase, Session pooler) |
| Proteksi | CSRF token (`timingSafeEqual`), Origin/Referer check, cookie HttpOnly/SameSite, constant-time login, RBAC, audit log, CSP & Permissions-Policy |
| Container | Docker + Docker Compose |
| Security tools | Semgrep (SAST), OWASP ZAP (DAST), npm audit (SCA) — CI menyusul |

## Struktur Repo

```
.
├─ docker-compose.yml            # development (web + api)
├─ docker-compose.prod.yml       # production-like
├─ .githooks/pre-push            # gate lokal opsional (security lead)
├─ .semgrep/rules.yml            # rules khusus proyek
├─ .semgrepignore
├─ .vscode/settings.json         # konfigurasi Semgrep lokal
├─ backend/
│  ├─ src/
│  │  ├─ config/env.ts           # validasi environment
│  │  ├─ lib/db.ts               # pg Pool (DATABASE_URL)
│  │  ├─ lib/password.ts         # bcrypt cost 12
│  │  ├─ lib/session.ts          # express-session + connect-pg-simple
│  │  ├─ lib/audit.ts            # audit_logs
│  │  ├─ middleware/auth.ts      # requireAuth / requireAdmin
│  │  ├─ middleware/csrf.ts      # token CSRF
│  │  ├─ middleware/error.ts
│  │  ├─ middleware/origin.ts    # validasi Origin + fallback Referer
│  │  ├─ routes/auth.ts          # register, login, logout, me, csrf
│  │  ├─ routes/films.ts         # katalog publik & detail film
│  │  ├─ routes/playlists.ts     # watchlist pribadi + pratinjau poster
│  │  ├─ routes/ratings.ts       # rating 1–5
│  │  ├─ routes/comments.ts      # review (1 per user per film) & moderasi
│  │  ├─ routes/me.ts            # statistik & aktivitas/selera genre user
│  │  ├─ routes/admin.ts         # manajemen film, user, & audit log
│  │  ├─ routes/health.ts
│  │  └─ schemas/                # validasi Zod (auth, film, user, admin)
│  ├─ certs/prod-ca-2021.crt     # CA Supabase (TLS verification)
│  ├─ scripts/check-db.ts
│  ├─ scripts/create-admin.ts
│  ├─ scripts/seed-users.ts
│  ├─ scripts/seed-films.ts
│  ├─ seed/films.json            # data awal katalog (bukan runtime)
│  ├─ docker-entrypoint.sh
│  ├─ .env.example
│  └─ Dockerfile
├─ frontend/
│  ├─ public/
│  │  ├─ favicon.svg             # logo tab browser SeriesVault
│  │  ├─ auth-action-bg.jpg      # latar sinematik halaman login/register
│  │  └─ theme-init.js           # inisialisasi tema terang/gelap anti-flicker
│  ├─ src/
│  │  ├─ App.tsx                 # routing + code splitting (React.lazy)
│  │  ├─ index.css               # entry point CSS modular
│  │  ├─ components/             # AuthShell, ConfirmModal, ProfileMenu, dll.
│  │  ├─ layouts/                # PublicLayout (mobile drawer), UserLayout, AdminLayout
│  │  ├─ lib/api.ts              # fetch + CSRF otomatis
│  │  ├─ pages/                  # Home, Auth, Dashboard, Watchlist, Admin
│  │  └─ styles/                 # CSS modular (base/, components/, pages/)
│  ├─ docker-entrypoint.sh
│  ├─ nginx.conf                 # stage prod (CSP, Permissions-Policy, proxy /api)
│  └─ Dockerfile
└─ supabase/migrations/
   ├─ 20261111170000_init.sql               # iterasi awal (legacy)
   ├─ 20261116130000_own_auth_schema.sql    # auth & tabel utama
   ├─ 20261118120000_film_media_fields.sql  # backdrop_url + cast_members
   └─ 20261125150000_one_review_per_user.sql # batas 1 review per user per film
```

## Prasyarat

- Docker Desktop (Compose v2) — harus berjalan.
- Git.
- Node.js 24 (opsional, untuk menjalankan tanpa Docker).
- Project Supabase (PostgreSQL) + connection string.

## Setup Pertama Kali

1. Clone repo:

   ```powershell
   git clone https://github.com/sosokhitam/Series-Vault.git
   cd Series-Vault
   ```

2. Siapkan environment backend:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Isi nilai asli. `DATABASE_URL` diminta ke owner (channel privat), `SESSION_SECRET` dibuat acak. **Jangan commit `backend/.env`.**

3. Jalankan:

   ```powershell
   docker compose up --build
   ```

4. Buka:
   - Frontend: http://localhost:5173
   - Health API: http://localhost:3000/api/health

5. Cek koneksi database:

   ```powershell
   docker compose exec api npm run check:db
   ```

6. Buat akun admin (sekali saja):

   ```powershell
   docker compose exec api npm run create:admin -- seriesadmin "PasswordKuat123"
   ```

7. Buat dua akun user uji:

   ```powershell
   docker compose exec api npm run seed:users
   docker compose exec api npm run seed:films
   ```

### Akun Uji

| Username | Role | Password |
| --- | --- | --- |
| `seriesadmin` | ADMIN | diatur saat `create:admin` (tidak disimpan di repo) |
| `user_satu` | USER | `UserSatu123` |
| `user_dua` | USER | `UserDua123` |

Ganti password akun uji sebelum demo publik.

## Environment Backend

| Variabel | Keterangan |
| --- | --- |
| `NODE_ENV` | `development` / `test` / `production` |
| `PORT` | Port Express (default 3000) |
| `DATABASE_URL` | **Wajib.** Connection string PostgreSQL dari Supabase → Connect → **Session pooler** (port 5432). Jangan menyertakan `sslmode=...` (parameter itu menimpa CA kustom aplikasi). |
| `SESSION_SECRET` | **Wajib**, minimal 32 karakter, acak |
| `APP_ORIGIN` | Origin frontend yang diizinkan, mis. `http://localhost:5173` |
| `COOKIE_SECURE` | `true` hanya saat HTTPS/production |

Frontend **tidak memiliki `.env`** dan tidak memegang kredensial database. Semua akses lewat Express (`/api`).

## Perintah

Backend (dari `backend/`):

```powershell
npm run dev                  # tsx watch
npm run typecheck
npm run build
npm start
npm run check:db             # tes koneksi PostgreSQL
npm run check:admin          # uji RBAC + CRUD + status user + audit
npm run check:user           # uji watchlist, rating, review, IDOR
npm run create:admin -- <username> <password>
npm run seed:users           # user_satu & user_dua
npm run seed:films           # data contoh katalog ke database
```

Frontend (dari `frontend/`):

```powershell
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Halaman Frontend

| Route | Akses | Keterangan |
| --- | --- | --- |
| `/` | Publik | Hero 2 kolom (poster showcase), filter tipe + chip genre dinamis + urutkan, deep-link `?film=<id>`, kategori 4×2, footer modern, & drawer mobile kanan |
| `/login` | Guest | Form login sinematik bertema film action; Admin diarahkan ke `/admin` |
| `/register` | Guest | Registrasi user dengan checklist syarat password interaktif |
| `/dashboard` | USER | Dashboard user: 4 kartu statistik, Watchlist Terbaru, Rekomendasi Populer (+ simpan cepat), Aktivitas Terbaru, & grafik Selera Genre |

| `/watchlist` | USER | Panel statistik, daftar watchlist berkolase 1–4 poster, pencarian/filter jenis/urutkan, metadata tanggal & durasi, modal buat/edit, template cepat, & modal konfirmasi hapus |
| `/watchlist/:id` | USER | Header sinematik blur, panel statistik, modal `+ Tambah Film` dengan pencarian katalog server-side, filter tipe/genre/tahun, sort, mode Grid/List, tanggal ditambahkan, & edit/hapus |

| `/watchlist` | USER | Daftar watchlist berkolase 1–4 poster, pencarian/urutkan, modal buat/edit, template cepat, & modal konfirmasi hapus |
| `/watchlist/:id` | USER | Header sinematik blur, modal `+ Tambah Film` langsung dari katalog, filter/sort, mode Grid/List, & edit/hapus |
| `/comments` | USER | Komentar Saya: daftar review milik sendiri, pencarian, pagination, dan hapus dengan konfirmasi |

| `/admin` | ADMIN | Dashboard admin informatif + statistik + aktivitas audit terbaru |
| `/admin/films` | ADMIN | CRUD katalog, pencarian, form tambah/ubah |
| `/admin/comments` | ADMIN | Moderasi komentar: cari berdasarkan username/film/isi, lihat rating, dan hapus dengan konfirmasi |
| `/admin/users` | ADMIN | Daftar pengguna + aktivasi/nonaktivasi USER |
| `/admin/audit-logs` | ADMIN | Audit log dengan filter aksi/aktor/tanggal + pagination |

Route dijaga di sisi klien sekaligus dimuat secara **code-splitting** (`React.lazy` + `Suspense`): guest diarahkan ke `/login`, USER yang membuka `/admin` dikembalikan ke `/dashboard`, dan ADMIN yang membuka area user diarahkan ke `/admin`. Seluruh tampilan mendukung **Dark Mode & Light Mode** serta responsif untuk desktop, tablet, dan mobile.

## Modul User

- **Detail film lewat modal katalog** (tanpa halaman terpisah): poster, backdrop, metadata, kredit, rating agregat, form review (rating + komentar), dan simpan ke watchlist.
- **Rating 1–5**: satu rating per user per film (upsert), agregat rata-rata + jumlah rating langsung tampil di katalog.
- **Satu review per user per film**: rating 1-5 + komentar (maks 2000 karakter) dikirim bersamaan. Review kedua ditolak; user harus menghapus review sendiri dulu untuk membuat baru. Tidak ada balasan/diskusi; admin dapat menghapus review siapa pun (tercatat di audit log).
- **Watchlist pribadi**: buat, ubah, hapus, tambah/keluarkan film. User lain mendapat **403** saat mencoba mengakses/mengubah watchlist yang bukan miliknya (IDOR). API internal tetap memakai path `/api/playlists`.
- **Kontrol**: seluruh endpoint user memakai `requireAuth`, validasi Zod, parameterized query, dan CSRF.

## Modul Admin

- **Katalog**: tambah, ubah, hapus, dan cari film/serial. Field: jenis, judul, sinopsis, genre (dipisah koma), tahun rilis, durasi, sutradara, pemeran, poster, dan backdrop.
- **Sumber konten**: semua data berasal dari database. `seed:films` memasukkan 8 contoh awal; setelah itu sepenuhnya dikelola admin. Semua poster/backdrop contoh memakai URL TMDB (tidak ada file gambar lokal).
- **Rating mulai 0**: tidak ada rating awal. Katalog menampilkan `0.0 (0 rating)` sampai user memberi rating 1–5.
- **Hanya katalog**: tidak ada streaming/trailer/tombol menonton; detail berisi metadata, rating, review, dan aksi watchlist.
- **Hero otomatis**: tiga film terbaru dipakai sebagai hero carousel, bukan data statis.
- **Validasi gambar**: `https://` host publik (katalog saat ini memakai TMDB); path lokal `/images/...` masih didukung untuk aset sendiri. IP literal/privat, `localhost`, `.local`, dan `.internal` ditolak (mitigasi SSRF). URL dinormalisasi; karakter kutip/backslash/whitespace ditolak agar tidak bisa merusak CSS. Gambar memakai `referrerPolicy="no-referrer"`; jika gagal dimuat, fallback berupa gambar SVG data-URI (tanpa file lokal).
- **Manajemen pengguna**: daftar akun, aktivasi/nonaktivasi akun USER. Menonaktifkan akun langsung menghapus sesinya; admin tidak dapat menonaktifkan akun sendiri atau akun ADMIN lain.
- **Audit log**: setiap login/logout dan aksi admin dicatat ke `audit_logs` tanpa password/token. Data tidak dihapus otomatis; UI menyediakan filter aksi/aktor/tanggal, pilihan ukuran halaman, dan pagination (10/25/50/100 per halaman).
- **Statistik**: jumlah film, user, review, dan audit log pada dashboard.

Seluruh endpoint `/api/admin/*` memakai `requireAuth` + `requireAdmin` (deny by default) dan validasi Zod. Query database memakai parameter binding; kolom sorting dan update memakai allowlist.

## Setelah `git pull`

1. `git pull origin main`
2. Jika `package-lock.json` berubah: `docker compose up --build` (entrypoint otomatis menjalankan `npm ci`)
3. Jika `backend/.env.example` bertambah variabel: update `backend/.env`
4. Jika ada migrasi baru: minta owner menerapkannya ke database
5. `docker compose up -d` jika container sudah ada

## Database

Supabase dipakai **hanya sebagai PostgreSQL**. Supabase Auth, Data API, dan `service_role` tidak dipakai lagi oleh aplikasi.

- Kredensial owner (project ref, DB password, access token) disimpan di `supabase/.env.local` (gitignored).
- Terapkan migrasi (Supabase CLI 3.x):

  ```powershell
  Get-Content supabase\.env.local | ForEach-Object {
    if ($_ -match '^([A-Z_]+)=(.*)$') { Set-Item -Path "Env:$($matches[1])" -Value $matches[2] }
  }
  supabase link --project-ref $env:SUPABASE_PROJECT_REF
  supabase db push --remote --yes
  ```

- Migrasi bersifat append-only; jangan edit yang sudah diterapkan dan jangan mengubah skema lewat dashboard.
- `DATABASE_URL` memakai **Session pooler** (port 5432) agar `express-session` dan prepared statement bekerja stabil. Jika password memuat karakter khusus, gunakan URI yang sudah di-encode dari dashboard. Jangan menambahkan `?sslmode=require` karena `pg-connection-string` akan mengganti objek `ssl` yang berisi CA kustom; biarkan `src/lib/databaseSsl.ts` yang mengaturnya.
- Koneksi TLS diverifikasi penuh memakai **Supabase Root CA 2021** di `backend/certs/prod-ca-2021.crt` (SHA-256 `80:70:25:AD:...:CA:FA`). Jangan mengganti ke `rejectUnauthorized: false`; sertifikat ini publik dan aman di-commit. Perbarui jika Supabase mengganti CA.
- Role `anon`/`authenticated` dicabut dari tabel aplikasi; otorisasi dijalankan di Express. RLS tetap aktif sebagai lapisan pertahanan.

### Skema Aktif

- `users` — `username` unik, `password_hash` (bcrypt cost 12), `role` (`USER`/`ADMIN`), `is_active`.
- `films` — `kind` (`FILM`/`SERIES`), judul, sinopsis, genre, tahun rilis, durasi, sutradara, `cast_members`, `poster_url`, `backdrop_url`.
- `playlists` + `playlist_items` — data watchlist pribadi milik user (nama tabel/API internal tetap `playlist`).
- `ratings` — skor 1–5, unik per user+film.
- `comments` — komentar user per film.
- `audit_logs` — jejak login, logout, dan aksi admin (append-only).
- `session` — penyimpanan sesi server (connect-pg-simple).

Tabel iterasi awal (`profiles`, `series`, `genres`, `series_genres`, `watchlist`, `audit_log`) masih ada sementara dan tidak dipakai kode aktif; akan dihapus setelah fitur katalog/watchlist selesai dimigrasikan.

## Autentikasi

- Registrasi: `username` (3–24 huruf kecil/angka/underscore) + password minimal 8 karakter dengan huruf kecil, huruf besar, dan angka.
- Password di-hash dengan **bcrypt cost 12**; kolom `password_hash` tidak pernah dikembalikan API.
- Login memakai `users` di PostgreSQL, bukan penyedia identitas eksternal.
- Pesan gagal login selalu identik: `Username atau password salah` (HTTP 401), dan verifikasi tetap menjalankan `bcrypt` terhadap *dummy hash* saat username tidak ditemukan untuk mencegah *timing-based user enumeration*.
- Sesi disimpan di tabel `session`; ID sesi diregenerasi saat login dan dihapus saat logout (dengan atribut `clearCookie` yang identik).
- Cookie `sv_session`: `HttpOnly`, `SameSite=Lax`, `Secure` saat production, idle timeout **30 menit** (rolling).
- Setiap request pengubah data wajib menyertakan header `X-CSRF-Token` (diverifikasi dengan `crypto.timingSafeEqual`) serta lolos validasi `Origin` (dengan fallback header `Referer`, wajib disertakan di mode `production`).
- Di stage produksi (`frontend/nginx.conf`), Nginx menerapkan header `Content-Security-Policy` (termasuk allowlist spesifik Google Fonts), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, dan `X-Permitted-Cross-Domain-Policies: none`.

Endpoint:

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/csrf` | Ambil token CSRF untuk sesi saat ini |
| POST | `/api/register` | `{ username, password }` |
| POST | `/api/login` | `{ username, password }`, set cookie sesi |
| POST | `/api/logout` | Hapus sesi server + cookie |
| GET | `/api/me` | Profil dari sesi aktif |
| GET | `/api/health` | Status API + database |
| GET | `/api/films` | Katalog publik (`q` judul/genre, `sort`, `order`, `limit`, `offset`) + `average_rating`, `rating_count`; fallback pencarian mirip (`pg_trgm`, flag `fuzzy`) bila tidak ada hasil persis |
| GET | `/api/films/:id` | Detail film + agregat rating |
| GET | `/api/admin/stats` | Statistik dashboard (ADMIN) |
| GET | `/api/admin/comments` | Daftar komentar untuk moderasi (ADMIN): `q`, `limit`, `offset`; berisi username, film, rating, dan waktu |
| GET | `/api/admin/users` | Daftar pengguna (ADMIN) |
| PATCH | `/api/admin/users/:id/status` | Aktif/nonaktif akun USER (ADMIN) |
| GET | `/api/films/:id/comments` | Review publik per film (`limit`, `offset`) |
| GET | `/api/films/:id/review` | Review milik user saat ini |
| PUT | `/api/films/:id/review` | Kirim review (rating + komentar sekaligus, satu per user) |
| DELETE | `/api/comments/:id` | Hapus review sendiri / moderasi admin |
| PUT | `/api/ratings/:filmId` | Beri/ubah rating 1–5 (login) |
| DELETE | `/api/ratings/:filmId` | Hapus rating sendiri |
| GET | `/api/ratings/mine/:filmId` | Rating user untuk film |
| GET | `/api/playlists` | Watchlist milik user + `film_count`, `series_count`, `total_duration_minutes`, `last_added_at`, & hingga 4 `preview_posters` |
| POST | `/api/playlists` | Buat watchlist |
| GET | `/api/playlists/:id` | Detail watchlist (pemilik) + `added_at` tiap judul |
| PATCH | `/api/playlists/:id` | Ubah watchlist (pemilik) |
| DELETE | `/api/playlists/:id` | Hapus watchlist (pemilik) |
| POST | `/api/playlists/:id/items` | Tambah film ke watchlist |
| DELETE | `/api/playlists/:id/items/:filmId` | Keluarkan film dari watchlist |
| GET | `/api/me/comments` | Komentar milik user saat ini saja (`q`, `limit`, `offset`) |
| GET | `/api/me/stats` | Jumlah watchlist, judul tersimpan, total durasi, rating, rata-rata skor, & ulasan user |
| GET | `/api/me/activity` | Aktivitas rating/ulasan terbaru user & 4 genre teratas |
| GET | `/api/admin/audit-logs` | Audit log (ADMIN): `limit` (maks 100), `offset`, `action`, `actor`, `from`, `to`; response berisi `items`, `total`, `actions` |
| POST | `/api/admin/films` | Tambah film (ADMIN) |
| PATCH | `/api/admin/films/:id` | Ubah film (ADMIN) |
| DELETE | `/api/admin/films/:id` | Hapus film (ADMIN) |

## Verifikasi Keamanan

```powershell
cd backend
npm run check:db
npm run check:admin
npm run check:user
```

Hasil pengujian manual terakhir:

- `check:admin`: **25/25 PASS** — RBAC admin/user, CRUD film + cast/backdrop, rating awal 0, validasi poster privat/HTTP/kutip, aktivasi/nonaktivasi user, pencabutan sesi, pagination/filter audit log.
- `check:user`: **28/28 PASS** — login user, rating upsert + hapus, watchlist CRUD + item, IDOR watchlist (403), satu review per user, review ulang setelah dihapus, moderasi admin, statistik user, audit moderasi.

- Registrasi tanpa CSRF → **403**; token salah → **403**.
- CSRF token dirotasi setelah login.
- Login → **200**, `/me` → **200**, logout → **204**, `/me` setelah logout → **401**.
- 5 login gagal → **401**; percobaan ke-6 → **429**.
- Username tidak terdaftar dan password salah menghasilkan pesan **identik**.
- Payload registrasi dengan `role: "ADMIN"` tetap menghasilkan role **USER**.
- Akun `is_active = false` ditolak login dengan **403**.
- `password_hash` tersimpan sebagai `$2b$12$...` (bcrypt cost 12).
- Tidak ada secret di file yang di-commit; `.env` dan `supabase/.env.local` ter-gitignore.

## SAST (Semgrep)

Semgrep **hanya dijalankan lokal oleh security lead**. Anggota lain tidak perlu memasang extension/CLI; pemeriksaan untuk mereka dilakukan otomatis oleh CI.

Konfigurasi tetap disimpan di repo agar rules lokal dan CI konsisten:

- `.vscode/settings.json` — ruleset Registry + rules lokal; `onlyGitDirty: true` agar ringan saat coding.
- `.semgrep/rules.yml` — 8 rules khusus proyek:
  - `dangerouslySetInnerHTML`,
  - `eval`/`new Function`,
  - `innerHTML`/`outerHTML`,
  - bcrypt cost < 12,
  - SQL string interpolation,
  - TLS verification dimatikan,
  - `rejectUnauthorized: false`,
  - hardcoded secret/token.
- `.semgrepignore` — mengecualikan dependency, build, `.env`, dan migrasi.

Ruleset Registry yang dipakai: `p/typescript`, `p/javascript`, `p/react`, `p/nodejs`, `p/owasp-top-ten`.

Di VS Code: `Ctrl+Shift+P` → `Semgrep: Scan all files in workspace`.

Di terminal (tanpa install CLI, memakai Docker):

```powershell
docker run --rm -v "${PWD}:/src" semgrep/semgrep semgrep scan `
  --config p/typescript --config p/react --config p/nodejs `
  --config p/owasp-top-ten --config /src/.semgrep/rules.yml `
  --metrics=off /src/backend/src /src/frontend/src
```

Hasil validasi rules: probe sengaja berisi 5 pola rentan menghasilkan 5 temuan; setelah probe dihapus, kode aktual menghasilkan 0 temuan.

Catatan: ekstensi VS Code memakai engine bawaan, tetapi jika meminta CLI, install `pipx install semgrep` lalu isi **Semgrep › Path** bila perlu.

### Lokal vs CI

- **Lokal (security lead saja):** VS Code extension dan/atau hook pre-push opsional di mesin sendiri.
- **Tim:** tidak perlu install apa pun. CI (GitHub Actions) akan menjalankan Semgrep pada PR/push memakai `.semgrep/rules.yml` + registry packs yang sama.

Hook pre-push **opsional** dan hanya aktif jika Anda sendiri menjalankan perintah ini di clone Anda (tersimpan di config lokal, tidak ikut repo):

```powershell
git config core.hooksPath .githooks
```

Dengan hook aktif, setiap `git push` menjalankan scan Docker pada `backend/src` dan `frontend/src`; temuan severity **ERROR** memblokir push. Teman tidak perlu menjalankan perintah tersebut. Untuk menonaktifkan di mesin Anda:

```powershell
git config --unset core.hooksPath
```

CI GitHub Actions akan menjadi gate utama tim dan rencananya mengunggah hasil sebagai SARIF ke GitHub Code Scanning.

## Docker

- Development: `docker compose up --build` — hot reload (polling aktif untuk Windows). Healthcheck `/api/health` dipasang sebelum middleware session/DB sehingga API tetap `healthy` walau Postgres sedang bermasalah; status database tetap terlihat di response health.
- Production-like: `docker compose -f docker-compose.prod.yml up --build` — Nginx di http://localhost:8080.
- `docker-entrypoint.sh` membandingkan hash `package-lock.json`; jika berubah, dependency di named volume diperbarui otomatis. Ini mencegah error “module not found” setelah `git pull`.
- Catatan prod: `COOKIE_SECURE=true` sehingga cookie hanya dikirim lewat HTTPS. Untuk uji lokal via `http://localhost:8080`, set sementara ke `false`.
- Jika volume dependency benar-benar rusak:

  ```powershell
  docker compose down -v
  docker compose up --build
  ```


