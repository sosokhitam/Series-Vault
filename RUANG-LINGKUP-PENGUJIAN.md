# Ruang Lingkup Pengujian Keamanan SeriesVault

Dokumen ini menjadi panduan cross testing untuk kelompok penguji eksternal.

## 1. Tujuan Pengujian

Memverifikasi bahwa kontrol keamanan SeriesVault berjalan sesuai Security Requirement, khususnya pada autentikasi, session, otorisasi, validasi input, perlindungan XSS/CSRF, dan audit log.

## 2. Lingkungan Pengujian

| Komponen | Detail |
|---|---|
| Frontend | `https://seriesvault.subekk.my.id` (Vercel) |
| Backend API | `https://series-vault-production.up.railway.app` (Railway) |
| Database | Supabase PostgreSQL |
| Lingkungan | Production dengan data QA terisolasi secara logis |
| Browser | Chrome/Edge terbaru |
| API client | Postman, curl, atau Playwright |
| Tools tambahan | DevTools, Supabase SQL Editor, Semgrep, npm audit |

Pengujian dilakukan di production untuk memvalidasi jalur deployment sebenarnya. Karena itu, seluruh data uji wajib memakai:

- Akun `qa_*`
- Film dengan awalan `[QA]`
- Playlist dengan awalan `[QA]`
- Komentar dengan awalan `[QA]`

Jangan menggunakan akun, film, playlist, atau komentar pengguna asli.

## 3. Akun Pengujian

| Akun | Role | Penggunaan |
|---|---|---|
| Guest | Tanpa login | Akses publik, login gagal, register |
| `qa_user_a` | USER | Watchlist, rating, review, IDOR |
| `qa_user_b` | USER | IDOR, pengujian akun nonaktif |
| `seriesadmin` | ADMIN | CRUD film, status user, audit log |

Kredensial diberikan secara terpisah oleh tim. Jangan menyimpan password di repository atau dokumen publik.

## 4. Cakupan Pengujian

### In Scope

- Registrasi, login, logout, dan session
- Rate limit login
- Cookie dan atribut session
- RBAC Admin/User
- IDOR watchlist dan komentar
- Validasi input rating, URL poster, dan field role
- SQL injection pada pencarian dan sorting
- XSS pada komentar
- CSRF
- Audit log admin
- Security headers API
- SAST Semgrep dan dependency audit

### Out of Scope

- Pengujian beban/DoS
- Scan aktif yang dapat mengubah data production
- Pengujian infrastruktur Vercel, Railway, atau Supabase secara internal
- Pengujian layanan streaming atau pihak ketiga
- Penghapusan data pengguna asli
- Perubahan source code atau konfigurasi production

## 5. Tools Pengujian

- Browser + DevTools
- Postman/curl untuk request API
- Burp Suite

## 6. Kriteria Keberhasilan

Pengujian dinyatakan berhasil apabila:

- Seluruh 20 test case menghasilkan status dan perilaku sesuai expected result.
- Akses lintas user ditolak dengan HTTP 403.
- Input tidak valid ditolak dengan HTTP 400.
- Rate limit login menghasilkan HTTP 429 pada percobaan ke-6.
- Payload XSS tidak tereksekusi.
- Request tanpa CSRF ditolak.
- Audit log mencatat aktivitas tanpa password/token.
- Data QA dibersihkan setelah pengujian.

## 7. Ketentuan Pelaksanaan

1. Jalankan test rate limit paling akhir.
2. Jangan menjalankan test deaktivasi akun terhadap user asli.
3. Untuk TC-004, aktifkan kembali `qa_user_b` setelah pengujian.
4. Jangan menghapus audit log.
5. Jangan menjalankan active scan atau tools destructive ke production.
6. Simpan bukti berupa screenshot, status code, response body, dan waktu pengujian.
7. Jangan menampilkan cookie, CSRF token, password, atau connection string pada bukti.

## 8. Tabel Test Case

Catatan:
- Base URL: `https://seriesvault.subekk.my.id`
- Endpoint POST/PATCH/DELETE wajib memakai cookie sesi dan header `X-CSRF-Token`.
- Semua data uji memakai akun `qa_*` dan data `[QA]`.
- TC-006 dijalankan setelah TC-005, masih dalam jendela 60 detik.

| Test Case ID | Security Requirement / Kategori | Aktor / Role yang Diuji | Skenario Pengujian | Prasyarat / Data Uji | Langkah Pengujian | Expected Result |
|---|---|---|---|---|---|---|
| TC-001 | SR-AUTH-01 ? Password Hashing | User | Memastikan password disimpan sebagai hash dan tidak dikembalikan API | Akun `qa_user_a` | 1. Login sebagai `qa_user_a`.<br>2. Buka `GET /api/me`.<br>3. Periksa response login dan `/api/me`.<br>4. Jika memiliki akses DB, periksa kolom `password_hash`. | HTTP 200; response tidak memuat `password_hash`; hash DB diawali `$2b$12$`. |
| TC-002 | SR-AUTH-02 ? Validasi Registrasi | Guest | Menolak password yang tidak memenuhi kebijakan | Username baru yang valid | 1. Buka halaman register.<br>2. Isi username valid.<br>3. Isi password `short`.<br>4. Klik daftar. | HTTP 400 dan password ditolak. |
| TC-003 | SR-AUTH-02 ? Pesan Login Generik | Guest | Memastikan pesan login gagal tidak membocorkan keberadaan username | Akun `qa_user_a`; satu username tidak terdaftar | 1. Login dengan password salah untuk `qa_user_a`.<br>2. Login dengan username tidak terdaftar.<br>3. Bandingkan status dan pesan error. | Keduanya HTTP 401 dengan pesan yang identik. |
| TC-004 | SR-AUTH-02 ? Akun Nonaktif | Admin, `qa_user_b` | Memastikan akun yang dinonaktifkan tidak dapat login | Admin dan akun `qa_user_b` | 1. Nonaktifkan `qa_user_b` melalui panel admin.<br>2. Coba login sebagai `qa_user_b`.<br>3. Aktifkan kembali `qa_user_b`. | Login akun nonaktif ditolak HTTP 403; akun kembali aktif setelah pengujian. |
| TC-005 | SR-AUTH-03 ? Rate Limit Login | Guest | Memastikan lima kegagalan login masih diproses sebagai autentikasi gagal | Username uji `qa_rate_*` | 1. Lakukan login gagal berturut-turut 5 kali dari IP yang sama.<br>2. Catat status setiap percobaan. | Percobaan ke-1 sampai ke-5 menghasilkan HTTP 401. |
| TC-006 | SR-AUTH-03 ? Rate Limit Login | Guest | Memastikan percobaan login ke-6 diblokir | TC-005 sudah dijalankan; masih dalam 60 detik | 1. Lakukan login gagal ke-6 dengan username yang sama.<br>2. Periksa audit log untuk `auth.login_rate_limited`. | HTTP 429; percobaan tercatat di audit log. |
| TC-007 | SR-SESS-01 ? Cookie Session | User | Memastikan cookie session memiliki atribut keamanan | Akun `qa_user_a` | 1. Login sebagai `qa_user_a`.<br>2. Buka DevTools ? Application ? Cookies.<br>3. Pilih cookie `sv_session`. | `HttpOnly` aktif; `SameSite=Lax`; `Secure` aktif pada HTTPS. |
| TC-008 | SR-SESS-01 ? Logout | User | Memastikan cookie lama tidak dapat digunakan setelah logout | Akun `qa_user_a` | 1. Login dan simpan cookie lama.<br>2. Logout.<br>3. Gunakan cookie lama untuk `GET /api/me`. | Request dengan cookie lama ditolak HTTP 401. |
| TC-009 | SR-AUTHZ-01 ? RBAC Admin | User, Guest | Memastikan endpoint admin hanya dapat diakses admin | Akun user dan guest | 1. Akses `GET /api/admin/users` sebagai user.<br>2. Ulangi sebagai guest. | User HTTP 403; guest HTTP 401. |
| TC-010 | SR-AUTHZ-01 ? RBAC Admin | User | Memastikan user tidak dapat memanggil endpoint tambah film | Akun `qa_user_a`; CSRF token | 1. Kirim `POST /api/admin/films` memakai cookie user.<br>2. Sertakan `X-CSRF-Token` yang valid. | HTTP 403; film tidak dibuat. |
| TC-011 | SR-AUTHZ-02 ? IDOR Watchlist | User A, User B | Memastikan user lain tidak dapat membaca atau menghapus playlist | Playlist `[QA]` milik `qa_user_a` | 1. Login sebagai `qa_user_b`.<br>2. Akses playlist User A dengan `GET /api/playlists/{id}`.<br>3. Coba hapus dengan `DELETE /api/playlists/{id}`. | GET dan DELETE ditolak HTTP 403. |
| TC-012 | SR-AUTHZ-02 ? IDOR Komentar | User A, User B | Memastikan user lain tidak dapat menghapus komentar | Komentar `[QA]` milik `qa_user_a` | 1. Login sebagai `qa_user_b`.<br>2. Kirim `DELETE /api/comments/{id}` untuk komentar User A.<br>3. Sertakan CSRF token valid. | HTTP 403; komentar tetap ada. |
| TC-013 | SR-INP-01 ? Boundary Rating | User | Menguji batas rating dan aturan satu review per film | Film `[QA]`; akun `qa_user_a` | 1. Kirim review dengan score `0`.<br>2. Kirim review dengan score `6`.<br>3. Kirim review valid score `1`.<br>4. Hapus review, lalu kirim score `5`. | Score `0` dan `6` ? HTTP 400; score `1` dan `5` ? HTTP 201. |
| TC-014 | SR-INP-01 ? SSRF Poster | Admin | Menolak URL poster yang mengarah ke alamat privat | Admin; judul `[QA]` baru | 1. Buka form tambah film.<br>2. Isi `poster_url=http://127.0.0.1/poster.jpg`.<br>3. Simpan film. | HTTP 400; film tidak dibuat. |
| TC-015 | SR-INP-01 ? Mass Assignment Role | Guest | Memastikan field role tidak dapat menaikkan hak akses | Username baru | 1. Kirim registrasi dengan `"role":"ADMIN"`.<br>2. Periksa response registrasi.<br>3. Login dan periksa `GET /api/me`. | Registrasi HTTP 201; role akun tetap `USER`. |
| TC-016 | SR-INP-02 ? SQL Injection | Guest | Memastikan payload SQL injection tidak dieksekusi | Tanpa login | 1. Akses `/api/films?q=' OR 1=1--&sort=rating;DROP TABLE users`.<br>2. Akses katalog normal setelah request berbahaya. | Request berbahaya ditolak HTTP 400; katalog berikutnya tetap HTTP 200. |
| TC-017 | SR-INP-02 ? Allowlist Sort | Guest | Menolak parameter sort di luar allowlist | Tanpa login | 1. Akses `/api/films?sort=password`. | HTTP 400. |
| TC-018 | SR-DATA-01 ? Stored XSS | User | Memastikan payload script tidak dieksekusi di browser | Film `[QA]`; akun `qa_user_a` | 1. Kirim review berisi `<script>alert(1)</script>`.<br>2. Buka film `[QA]` di browser.<br>3. Periksa teks review dan dialog browser. | Review tersimpan HTTP 201; payload tampil sebagai teks; tidak ada alert. |
| TC-019 | SR-DATA-01 ? CSRF | User | Memastikan request mutasi tanpa CSRF ditolak | Akun `qa_user_a` | 1. POST `/api/playlists` tanpa `X-CSRF-Token`.<br>2. Ulangi POST dengan token valid. | Tanpa token HTTP 403; dengan token HTTP 201. |
| TC-020 | SR-LOG-01 ? Audit Log | Admin | Memastikan aktivitas tercatat tanpa data sensitif | Admin | 1. Lakukan login gagal dan login sukses.<br>2. Lakukan hapus komentar uji melalui admin.<br>3. Buka halaman Audit Log. | Aktivitas tercatat dengan aktor, aksi, IP, dan waktu; tidak ada password/token. |


