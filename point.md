# Catatan Diskusi: Proyek Bioskop "VIIIVIV"

> File ini diperbarui di setiap balasan. Kalau limit habis, download file ini lalu tempel isinya (atau upload) di chat/akun baru supaya diskusi bisa dilanjutkan.
> Terakhir diperbarui: 2 Desember 2026 (iterasi 8: film otomatis dari TMDB)

## 1. Konteks proyek
- Aplikasi pemesanan tiket bioskop, Next.js (App Router) + TypeScript, jalan di `localhost:3000`.
- Nama brand: **VIIIVIV**. Tema gelap navy (`--bg #060619`), aksen amber (`--accent #f5920b`), tiket berwarna kertas krem (`--paper`).
- Font: Fraunces (serif, judul) dan DM Sans (isi).
- Data disimpan di file JSON `.data/db.json` lewat `lib/store.ts` (demo, bisa diganti Supabase/Postgres).
- Library: `qrcode.react` (QR), three.js (pandangan 3D kursi, lazy load).

## 2. Struktur file (dari screenshot Explorer)
```
app/
  api/book|hold|seats/route.ts
  checkout/[holdId]/page.tsx
  film/[id]/page.tsx
  show/[showId]/page.tsx
  ticket/[code]/page.tsx      <- diubah
  globals.css                 <- diubah
  layout.tsx, not-found.tsx, page.tsx, icon.svg
components/
  Backdrop, Checkout, Header, HeroCarousel, Poster, Schedule,
  SearchBox, SeatMap, SeatPicker, SeatPreview, SeatView,
  TicketView.tsx              <- diubah
lib/
  cinema3d.ts, data.ts, layout.ts, room.ts, store.ts
```

## 3. Masalah yang dilaporkan di halaman tiket (`/ticket/[code]`)
1. **Cetak ikut petunjuk kursi.** Yang ingin dicetak hanya tiketnya. Petunjuk/peta kursi tidak boleh ikut.
2. **Tombol "Cetak tiket" dan "Pesan lagi" tidak bisa diklik saat scroll.** Penyebab: kartu tiket `.paper` memakai `position: sticky`, sedangkan tombol ada di luar elemen sticky itu, jadi kartu menimpa tombol.
3. **Tampilan halaman kurang menarik dan terlalu sedikit isinya.** Minta tampilan bagus, keren, menarik.

## 4. Perbaikan yang sudah dibuat
### Cetak (`globals.css` blok `@media print`)
- Disembunyikan saat cetak: header, footer, hero, kolom kiri (rute, info, ringkasan), tombol (`.site-header, .site-footer, .no-print, .tk-hero, .tk-info`).
- Yang tercetak: hanya `.print-area` berisi tiket (lebar 105 mm, di tengah A4 portrait) + satu baris catatan kecil.
- `@page { margin: 0 }` menghilangkan header/footer bawaan browser (URL, tanggal, nomor halaman).
- `print-color-adjust: exact` supaya warna krem tiket ikut tercetak.
- `break-inside: avoid` supaya tiket tidak terpotong jadi 2 halaman (sebelumnya terpotong).

### Tombol tidak bisa diklik
- Sticky dipindah ke wrapper `.tk-side` yang membungkus tiket + tombol sekaligus. `.paper` tidak lagi sticky.
- Sticky hanya aktif di layar lebar dan cukup tinggi (`min-width: 961px` dan `min-height: 760px`), jadi di layar pendek tidak ada yang terpotong.
- Di HP, tiket tampil paling atas (`order: -1`).

### Tampilan baru
- **Hero konfirmasi** dengan backdrop poster ter-blur, centang animasi (satu-satunya animasi saat load), judul "Selamat menonton, {nama}.", ringkasan film, dan **hitung mundur** ("Film tayang dalam 2 jam 14 menit", update tiap 30 detik).
- **Tiket** sekarang punya poster kecil, genre dan rating.
- Kartu **Menuju kursi Anda** (peta rute + langkah, tab kalau kursi lebih dari satu).
- Kartu **Sebelum berangkat** (4 tips).
- Kartu **Ringkasan pembayaran** (rincian per kursi, tier, total, metode bayar).
- Aksi baru: **Simpan ke kalender** (.ics dengan pengingat 60 menit), **Salin kode**, **Bagikan** (hanya muncul jika browser mendukung Web Share).
- `page.tsx` sekarang meneruskan props baru ke `TicketView`: `firstName, poster, tint, genre, rating, duration, startsAt`.

## 5. File yang diubah (3 + 1 catatan)
| File | Lokasi di proyek |
|---|---|
| `TicketView.tsx` | `components/TicketView.tsx` (ganti total) |
| `page.tsx` | `app/ticket/[code]/page.tsx` (ganti total) |
| `globals.css` | `app/globals.css` (ganti total; bagian lain tidak diubah, hanya blok Tiket dan blok Print, plus 2 baris kecil di blok Responsif) |

`SeatMap.tsx` tidak diubah (dipakai dengan props yang sama: `mode="route" mine target`).

## 6. Asumsi yang perlu dicek
- Gambar poster diambil dari `${poster}-480.webp` (kartu tiket) dan `${poster}-bg.webp` (backdrop hero), sesuai komentar di `data.ts`. Jika berkas tidak ada, gambar otomatis disembunyikan (tidak error).
- Teks tips ("datang 15 menit lebih awal", dll.) adalah teks contoh, silakan sesuaikan dengan aturan bioskop yang sebenarnya.
- Belum diuji di proyek Anda (saya tidak punya akses ke sana). Kalau ada error TypeScript atau tampilan janggal, kirim pesan error atau screenshot-nya.
- `SeatMap.tsx` belum pernah saya lihat. Kalau ingin peta rute ikut dipercantik, kirim file itu.

## 7. Cara cek hasil
1. Ganti 3 file di atas, jalankan ulang `npm run dev`.
2. Buka `/ticket/KODE`, scroll ke bawah: tombol Cetak dan Pesan lagi harus tetap bisa diklik.
3. Klik **Cetak tiket**: pratinjau harus 1 halaman, hanya berisi tiket. Kalau masih ada header/footer browser, matikan opsi "Header dan footer" di "Setelan lain".

## 8. Rencana / ide lanjutan (belum dikerjakan)
- (SELESAI, lihat bagian 10) Pilihan ukuran cetak.
- (SELESAI, lihat bagian 10) Ganti `lib/store.ts` ke database sungguhan.
- (SELESAI, lihat bagian 11) Mempercantik beranda, film, pilih kursi, checkout, dan `SeatMap` mode rute.

## 10. Iterasi 2 (2 Des 2026)
### Ukuran cetak (selesai)
- Di halaman tiket ada pilihan **Ukuran tiket** (105 mm, default) dan **A4 penuh** (tiket diperbesar 1,6x lewat `zoom`, lebar 170 mm).
- Cara kerja: tombol Cetak memasang `data-print="a4|ticket"` di `<html>`, memanggil `window.print()`, lalu dibersihkan lewat event `afterprint`. CSS-nya di blok `@media print` pada `globals.css`.
- File: `components/TicketView.tsx` dan `app/globals.css` (ganti total lagi, ada tambahan).

### Database (selesai, sudah diuji ke PostgreSQL 16 sungguhan)
- `lib/store.ts` baru. Ada `DATABASE_URL` -> PostgreSQL; tidak ada -> file JSON lama (demo lokal). **API `withDb(fn)` tidak berubah**, jadi route `api/book`, `api/hold`, `api/seats` tidak perlu diubah.
- Tabel `holds` dan `bookings` dibuat otomatis (atau jalankan `db/schema.sql` manual).
- Penulisan memakai transaksi + `pg_advisory_xact_lock`, jadi aman dari double-booking. Hold kedaluwarsa dihapus otomatis.
- Pengujian: insert, hold kedaluwarsa terhapus, 20 penulisan paralel semua tersimpan, delete.
- Langkah pasang: `npm i postgres`; isi env `DATABASE_URL` (di Vercel: Settings > Environment Variables; pakai connection string **pooled** dari Neon/Supabase). Postgres lokal tanpa SSL: tambah `DATABASE_SSL=off`.
- Keterbatasan: `withDb` memuat semua baris tiap panggilan. Aman untuk demo dan skala kecil. Kalau data sudah ribuan booking, ganti dengan query per jadwal (perlu melihat route API).
- Pastikan folder `.data` ada di `.gitignore` (sudah ada di proyek).

### Masih menunggu file untuk
Mempercantik beranda, film, pilih kursi, checkout, dan `SeatMap` mode rute. File yang dibutuhkan:
`app/page.tsx`, `app/film/[id]/page.tsx`, `app/show/[showId]/page.tsx`, `app/checkout/[holdId]/page.tsx`, `app/layout.tsx`, `components/HeroCarousel.tsx`, `components/Schedule.tsx`, `components/Poster.tsx`, `components/Header.tsx`, `components/SeatPicker.tsx`, `components/SeatMap.tsx`, `components/Checkout.tsx`.
Catatan: yang bagian pilih kursi terlihat memakai gaya terpisah (`.sp-*`, hijau mint, mobile-first) dan berbeda dari tema amber. Perlu diputuskan apakah disatukan ke tema amber.

### Pasang database di Supabase (jawaban pertanyaan user)
- Cukup tempel `db/schema.sql` di SQL Editor (opsional, tabel juga dibuat otomatis) **dan** tetap perlu `npm i postgres` + `DATABASE_URL` di `.env.local` / Vercel.
- Pakai **Transaction pooler** (port 6543) dari tombol Connect, bukan Direct connection (IPv6, sering gagal di Vercel).
- `schema.sql` sekarang menyalakan Row Level Security di `holds` dan `bookings` supaya data (nama, HP) tidak terbuka lewat API publik Supabase. Aplikasi tidak terpengaruh karena memakai role `postgres`.

### Cara membuat tabel lewat proyek (tanpa tempel SQL)
- **Otomatis:** `lib/store.ts` menjalankan `create table if not exists` + RLS saat request pertama yang menyentuh database. Tidak perlu apa-apa.
- **Manual sekali jalan (opsional):** `node --env-file=.env.local scripts/setup-db.mjs` (Node 20.6+, perlu `npm i postgres`). Membaca `db/schema.sql`, aman diulang.
- Keduanya sudah diuji ke PostgreSQL 16 (tabel terbentuk, RLS aktif, aman dijalankan berulang).
- File baru: `scripts/setup-db.mjs`; `lib/store.ts` diperbarui (menambah RLS).

### Status user (2 Des 2026) - DATABASE SELESAI
- Supabase project dibuat (region Tokyo, ap-northeast-1), `scripts/setup-db.mjs` dan `db/schema.sql` dibuat lewat PowerShell, skrip sukses: "Selesai. Tabel tersedia: bookings, holds".
- Tersisa: pastikan `lib/store.ts` versi baru terpasang, tes 1 booking dan cek Table Editor, reset password database (sempat terkirim di chat), set `DATABASE_URL` di Vercel saat deploy.
- Berikutnya: user kirim file halaman (daftar di bagian 10) untuk dipercantik; tunggu jawaban soal gaya halaman pilih kursi (mint vs amber).

### Riwayat status sebelumnya
- `npm i postgres` sudah dijalankan di `C:\Users\USER\Downloads\bioskop-senja\bioskop-senja` (Windows/PowerShell).
- Langkah tersisa: ganti `lib/store.ts`, buat `.env.local` berisi `DATABASE_URL`, restart `npm run dev`, cek lewat `scripts/setup-db.mjs` atau Table Editor.
- Cara dapat `DATABASE_URL`: dashboard Supabase > buka project > tombol **Connect** (atas halaman) > pilih **Transaction pooler** > salin string > ganti `[YOUR-PASSWORD]`. Lupa password: Project Settings > Database > Reset database password. Karakter khusus di password harus di-URL-encode (`@` = `%40`, `#` = `%23`).

## 11. Iterasi 3: tampilan semua halaman (2 Des 2026)
Keputusan: halaman pilih kursi **disatukan ke tema navy + amber** (sebelumnya hijau mint), supaya seluruh situs satu gaya.

File yang diganti (6):
| File | Isi perubahan |
|---|---|
| `app/globals.css` | Blok Film diganti; blok Pilih kursi + Pandangan 3D ditulis ulang (amber, layar lebar sampai 780px di desktop); tambahan CSS beranda, checkout, denah rute |
| `app/page.tsx` (beranda) | Strip 3 keunggulan di bawah banner (pilih kursi dari denah, pandangan 3D, tiket QR + rute) |
| `app/film/[id]/page.tsx` | Latar poster ter-blur, poster berbingkai, kartu harga Standar/Recliner (dari `TIERS`), jadwal bergaya baru |
| `components/Checkout.tsx` | Stepper (Pilih kursi > Pembayaran > Tiket), poster di ringkasan pesanan, timer memerah saat sisa 60 detik |
| `components/SeatMap.tsx` | Mode rute: baris tujuan disorot, label baris tujuan menyala, pintu yang dipakai berlabel MASUK dan menyala, kursi tujuan berpendar |
| `components/TicketView.tsx` | Legenda di bawah denah rute (Pintu masuk, Kursi tujuan, Kursi lain) |

Tidak diubah: `Header, Poster, Schedule, SearchBox, SeatPicker, SeatPreview, SeatView, HeroCarousel, Backdrop, layout.tsx, app/show/[showId]/page.tsx, app/checkout/[holdId]/page.tsx`. Halaman pilih kursi berubah penampilannya hanya lewat CSS.
- Warna kursi: standar `#2b2e63`/`#3b3f86` (navy), recliner `#7a3550`, dipilih = amber.
- Sudah dicek: TypeScript lolos (`tsc --noEmit`) di proyek tiruan dengan semua file. **Belum dilihat di browser**, jadi kemungkinan perlu penyesuaian kecil setelah user mencoba.
- `Backdrop.tsx` tampaknya tidak dipakai lagi (banner pakai poster); boleh dihapus kalau memang tidak diimpor.
- `components/Schedule.tsx` tidak diubah, gayanya berubah lewat CSS (`.day`, `.slot`).

Ide berikutnya (belum dikerjakan): halaman `not-found.tsx`, loading skeleton, footer yang lebih kaya, peningkatan `HeroCarousel`, uji di HP, deploy Vercel + `DATABASE_URL`.

## 12. Iterasi 4: akun, segera tayang, latar gambar, pilih kursi (2 Des 2026)
Permintaan user: (1) ganti nama VII-IV-IV jadi **VIIIVIV**; (2) web ala M-Tix/CGV; (3) wajib punya akun untuk memesan, jadi ada login/daftar; (4) halaman **Segera tayang**; (5) latar halaman film pakai gambar (bukan oranye polos) dan gambar kiriman user; (6) halaman pilih kursi seperti referensi "Ticker" (gambar 2) tapi lebih bagus; (7) semua gambar disesuaikan.

### Akun (tanpa library tambahan)
- `lib/session.ts`: token sesi HMAC-SHA256 di cookie httpOnly `bt_session` (30 hari), Web Crypto, jalan di middleware dan Node. `safeNext()` cegah open redirect.
- `lib/users.ts`: tabel `users` dan `user_bookings` (PostgreSQL, dibuat otomatis + RLS) atau `.data/users.json` kalau tanpa `DATABASE_URL`. Password di-hash scrypt + salt.
- `lib/auth.ts` (`getCurrentUser`), `lib/ratelimit.ts` (batas percobaan login/daftar, di memori per instance).
- `middleware.ts` (root proyek, sejajar `package.json`): `/show/*`, `/checkout/*`, `/akun/*`, `/api/hold`, `/api/book`, `/api/account/*` wajib login. Belum login -> `/masuk?next=...` (API -> 401). Sudah login membuka `/masuk` atau `/daftar` -> dialihkan. Beranda, film, segera tayang, dan `/ticket/KODE` tetap terbuka.
- API: `api/auth/{register,login,logout,me}`, `api/account/claim`.
- **Route lama `api/hold`, `api/book`, `api/seats` TIDAK diubah** (file-nya tidak pernah dikirim). Penautan tiket ke akun dilakukan `Checkout.tsx` yang memanggil `/api/account/claim` setelah bayar (hanya berlaku untuk booking < 10 menit). Tiket lama bisa ditambah di `/akun` dengan kode + nomor WhatsApp pemesan.
- **Wajib di produksi: env `AUTH_SECRET`** (min. 16 karakter). Buat: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Tanpa itu, aplikasi production error. Lokal boleh kosong.
- Halaman: `/masuk`, `/daftar` (latar slideshow gambar film, form kaca), `/akun` ("Tiket saya": akan datang, riwayat, tambah tiket), header baru (tombol Masuk/Daftar atau menu avatar), tab bawah di HP (`MobileNav`).
- Diuji: 28 tes lolos di backend file dan PostgreSQL (hash, email kembar, tautan tiket, token palsu/kedaluwarsa, semua aturan middleware).
- Next 16.4.6 (versi user): `middleware.ts` diganti **`proxy.ts`** (fungsi diekspor sebagai `proxy`). Hapus `middleware.ts` lama di folder utama, pakai `proxy.ts`. Isi dan aturan sama, 28 tes tetap lolos.

### Segera tayang
- `lib/data.ts`: `UPCOMING` (5 film dari pemberitaan Des 2026: Desember Jani 10 Des, Avengers: Doomsday 16 Des (jadwal Indonesia dari XXI/CGV/Cinepolis), Dune: Part Three 18 Des (tanggal global), 5 cm: Revolusi Hati 24 Des, Gak Masuk Akal 7 Jan 2027). Sinopsis ditulis singkat dan hati-hati. **Cek ulang tanggal sebelum dipakai sungguhan.** Poster = ilustrasi otomatis (`ComingPoster`); isi field `poster` kalau punya poster asli.
- Halaman `/segera-tayang` (rilis terdekat besar + grid), `/segera-tayang/[id]` (detail + hitung mundur + "Ingatkan saya" + tambah ke kalender). Pengingat hanya tersimpan di perangkat (localStorage), bukan notifikasi sungguhan. Baris "Segera tayang" juga ada di beranda.

### Gambar latar
- 8 gambar kiriman user diolah (dipotong/diperbesar, WebP) dan **menimpa** `public/posters/<slug>-bg.webp`: demon-slayer-infinity-castle, avengers-endgame (digeser ke kanan agar logo tidak tertimpa teks), deadpool-wolverine dan iron-man (dipotong dari gambar potret), spider-man-brand-new-day (sumber hanya 234x123 px, hasil agak lembut), the-conjuring-last-rites, naruto-the-last, dilan-1990. Backup dulu file `-bg.webp` lama kalau perlu.
- Dipakai di: banner beranda, latar halaman film (tajam, tidak buram lagi), kartu info di halaman pilih kursi, hero tiket (buram), slideshow halaman masuk/daftar. Gambar beresolusi lebih besar akan lebih tajam.

### Pilih kursi (gaya Ticker)
- Desktop >= 1000px: dua kolom. Kiri panel kursi (judul, legenda, jam tayang, layar kubah bercahaya, kursi bentuk lengkung dengan bantalan, label baris kiri-kanan). Kanan info film (gambar latar, tanggal/jam, harga Standar/Recliner, sinopsis, durasi/rating/studio). Ada stepper 3 langkah. HP tetap satu kolom seperti sebelumnya. Logika pilih/tahan kursi tidak diubah.
- `app/show/[showId]/page.tsx` sekarang mengirim prop `info` ke `SeatPicker`.

### Daftar file iterasi ini
Baru: `proxy.ts` (dulu `middleware.ts`), `lib/{session,users,auth,ratelimit}.ts`, `app/api/auth/{register,login,logout,me}/route.ts`, `app/api/account/claim/route.ts`, `app/masuk/page.tsx`, `app/daftar/page.tsx`, `app/akun/page.tsx`, `app/segera-tayang/page.tsx`, `app/segera-tayang/[id]/page.tsx`, `components/{AuthForm,ClaimForm,ComingPoster,RemindButton,LogoutButton,UserMenu,MobileNav}.tsx`, 8 berkas `public/posters/*-bg.webp`.
Diganti: `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `app/film/[id]/page.tsx`, `app/show/[showId]/page.tsx`, `components/{Header,SeatPicker,Checkout,TicketView}.tsx`, `lib/data.ts` (hanya ditambah blok Segera tayang), `lib/store.ts` (hanya `getSql` diekspor).
Pastikan `package.json` sudah punya `postgres` (ya, sudah dipasang). Tidak ada library baru.
- TypeScript lolos (`tsc --noEmit`). **Belum dilihat di browser.**

### Ide berikutnya
Lupa password / ganti password, verifikasi email, kirim notifikasi pengingat sungguhan, halaman promo, filter bioskop/kota ala M-Tix, batasi `/ticket/KODE` hanya untuk pemilik, ubah route `api/book` agar menyimpan `userId` langsung (butuh file route-nya), poster asli film segera tayang.

## 13. Perbaikan kecepatan dan "Memproses…" menggantung (2 Des 2026)
Keluhan: pesan tiket dan halaman pembayaran lemot, tombol bayar tertahan di "Memproses…".
Penyebab (diukur dengan latensi jaringan buatan ~80 ms per round-trip, meniru jarak ke Supabase Tokyo):
- Koneksi database hanya 1 (`max: 1`) dan setiap `withDb` selalu membuka transaksi + kunci global, jadi semua request (halaman, header, polling kursi tiap 8 detik, bayar) antre satu per satu. Lima baca bersamaan = 2,4 detik.
- Pembuatan tabel (`ALTER TABLE ... ROW LEVEL SECURITY`) dijalankan lagi tiap route pertama kali dipakai. Perintah itu mengunci tabel dan bisa menahan request lain.
- Dev server berjalan di komputer lokal, sedangkan database di Tokyo, jadi tiap query membawa jeda jaringan. Setelah deploy dan fungsi Vercel diletakkan dekat database, jedanya jauh lebih kecil.

Perbaikan:
- `lib/store.ts`: pool 4 koneksi, klien disimpan di `globalThis`; **jalur baca cepat** (tanpa transaksi dan kunci; kalau `fn` tidak mengubah data, hasil langsung dipakai); jalur tulis tetap transaksi + kunci, perintahnya dikirim berbarengan (pipelining); `lock_timeout` 8 detik supaya gagal cepat, bukan menggantung; `connect_timeout` 10 detik; pengecekan tabel hanya satu query ringan (tanpa DDL kalau sudah siap).
- `lib/users.ts`: pola pengecekan tabel yang sama; hasil `findUserById` disimpan 60 detik di memori (dipakai header di tiap halaman).
- `components/Checkout.tsx`: tombol bayar punya batas waktu 30 detik dengan pesan jelas, tautan tiket ke akun 5 detik.
- Hasil ukur: baca 490 ms -> 83 ms; 5 baca paralel 2449 ms -> 328 ms; tulis 655 ms -> 534 ms.
- Diuji di Postgres dan file JSON: 12 orang berebut kursi yang sama -> hanya 1 berhasil; 20 kursi berbeda bersamaan semua berhasil; hold kedaluwarsa tidak terbaca; 28 tes akun lolos.
- Saran: saat deploy ke Vercel atur region fungsi ke Tokyo (`hnd1`) karena project Supabase ada di ap-northeast-1. Opsi lain: buat project Supabase baru di Singapore (lebih dekat ke Indonesia), lalu jalankan `scripts/setup-db.mjs` lagi. Uji kecepatan sebenarnya dengan `npm run build` lalu `npm start` (mode dev lebih lambat karena kompilasi).
- Catatan: `fn` di `withDb` dijalankan dua kali untuk operasi tulis (sekali di salinan, sekali di dalam transaksi). Aman untuk route sekarang. Jangan taruh efek samping di luar `db` (kirim email, dsb.) di dalam `fn`.

## 14. Iterasi 5: poster baru, menu profil, hapus tulisan demo (2 Des 2026)
Permintaan: (1) pakai poster kiriman user untuk film; (2) tampilan profil user "penyok", buat bagus; (3) hapus tulisan "Proyek demo, bukan bioskop sungguhan" dan "Pembayaran disimulasikan", anggap ini sungguhan.

### Poster dan film (interpretasi: poster kiriman = film yang kini tayang atau segera tayang)
Status dicek lewat berita (Des 2026):
- **Sedang tayang (baru):** Godzilla Minus Zero (tayang 4 Nov, 135 mnt, 13+), Hexed (tayang di Indonesia 27 Nov, 109 mnt), The Cat in the Hat (4 Nov, 114 mnt), dan Fast X (film 2023, sama seperti film lama lain di daftar). Studio 6 sampai 9, jam tayang dibuat sendiri. Rating Hexed dan Cat in the Hat ("SU") belum terverifikasi, cek ulang.
- **Segera tayang (poster asli menggantikan poster ilustrasi):** Avengers: Doomsday (16 Des), Dune: Part Three (18 Des).
- Poster 2:3 dipotong tengah, ukuran 240/480/800 px. Latar lebar (`-bg.webp`) dibuat dari bagian gambar tanpa tulisan judul, sisi kiri diisi gradasi gelap agar teks banner terbaca. Gambar "Endgame Encore" dipakai sebagai latar Avengers: Endgame.
- Urutan banner beranda: Godzilla, Hexed, Cat in the Hat, lalu film lama. Genre baru: Animasi.
- Film lama (Deadpool, dll.) tidak diganti posternya karena kiriman bukan film itu. Kalau ingin film lama dihapus dari daftar, hapus objeknya di `MOVIES` (`lib/data.ts`).
- File: `lib/data.ts`, `public/posters/*` (24 berkas baru + `-bg` Endgame diganti), `app/segera-tayang/[id]/page.tsx` (latar gambar kalau ada poster).

### Menu profil
- `components/UserMenu.tsx` + CSS (`.um-*`): tombol seragam dengan kolom cari (tinggi 42, sudut 12), avatar inisial hanya dari huruf (sebelumnya "Konsel 12" jadi "K1"), panah memutar, popover lebar 288 dengan avatar besar, nama, email, menu berikon (Tiket saya, Sedang tayang, Segera tayang), tombol Keluar merah lembut. Di HP hanya avatar, popover lebar penuh.

### Footer dan teks
- Footer baru di `app/layout.tsx` (merek, tautan, hak cipta `new Date().getFullYear()`). Tulisan demo/simulasi dihapus. Catatan di `Checkout.tsx` diganti kalimat netral.
- **Catatan jujur:** pembayaran di kode tetap simulasi (tidak ada uang diproses). Kalau situs dipakai sungguhan, perlu payment gateway (mis. Midtrans/Xendit) dan syarat layanan.
- `components/AuthForm.tsx`: slideshow login memakai latar Godzilla, Hexed, Demon Slayer, Deadpool.
- Diuji: TypeScript lolos; semua berkas poster film baru ada. Belum dilihat di browser.

## 15. Iterasi 6: poster film segera tayang + halaman pembayaran baru (3 Des 2026)
Permintaan: (1) film "segera tayang" yang tidak punya gambar (poster ilustrasi) diganti dengan poster kiriman user; (2) halaman pembayaran dibuat lebih bagus, keren, smooth.

### Film (status dicek lewat berita)
- **3726 MDPL**: tayang 3 Des 2026 (hari ini) -> masuk **Sedang tayang** (Studio 10). Drama romantis/petualangan, Falcon Pictures, sutradara Fajar Bustomi, adaptasi novel Nurwina Sari. **Durasi (115 mnt) dan rating (13+) adalah perkiraan**, belum ketemu sumber resmi, cek ulang.
- **Violent Night 2**: tayang di Indonesia 2 Des 2026 (IDN Times; tanggal 4 Des adalah jadwal AS) -> **Sedang tayang** (Studio 11), 110 mnt, rating 17+ (perkiraan dari klasifikasi R).
- **The Angry Birds Movie 3**: Indonesia 23 Des 2026 (Box Office Mojo) -> **Segera tayang**.
- **Jumanji: Open World**: 25 Des 2026 (tanggal global, mundur dari 11 Des) -> **Segera tayang**, jadwal Indonesia menyusul.
- Segera tayang sekarang: Avengers: Doomsday (16 Des), Dune: Part Three (18 Des), Angry Birds 3 (23 Des), Jumanji (25 Des). Semuanya berposter asli.
- **Dihapus dari daftar segera tayang** karena tidak punya gambar: Desember Jani (10 Des, Palari Films), 5 cm: Revolusi Hati (24 Des, Soraya), Gak Masuk Akal (7 Jan 2027, Leo Pictures). Tambahkan lagi di `UPCOMING` (`lib/data.ts`) kalau sudah punya poster; tanpa field `poster` otomatis jadi poster ilustrasi.
- Berkas baru: `public/posters/{3726-mdpl,violent-night-2,angry-birds-3,jumanji-open-world}-{240,480,800,bg}.webp` (16 berkas). Poster dipotong tengah rasio 2:3; latar dari gambar tanpa tulisan judul.
- Studio sekarang sampai Studio 11.

### Halaman pembayaran (`components/Checkout.tsx` ditulis ulang + CSS `.co-*`)
- Cincin timer animasi (berubah merah dan berdenyut saat sisa 60 detik), kartu bernomor "Data pemesan" dan "Metode pembayaran" yang masuk bertahap.
- Metode bayar berupa kartu dengan ikon netral + keterangan, tanda pilih membesar halus, fokus keyboard jelas.
- Bar bayar menempel di bawah layar (total + tombol Bayar dengan ikon gembok, spinner saat memproses).
- Setelah berhasil: layar "Pembayaran berhasil" dengan centang beranimasi 1,4 detik, lalu pindah ke tiket.
- Skeleton saat memuat, panel "waktu habis" yang lebih rapi, pesan error berikon.
- Ringkasan pesanan di kanan menempel saat scroll. Logika bayar, batas waktu 30 detik, dan penautan tiket ke akun tidak berubah.
- Diuji: TypeScript lolos; data dan poster film baru lengkap. Belum dilihat di browser.

## 16. Iterasi 7: tombol kembali + latar halaman masuk/daftar (4 Des 2026)
Permintaan: (1) tombol "Ubah kursi" jangan sekadar teks, samakan gayanya; (2) latar halaman masuk dan daftar dibuat lebih bagus dan keren.
- **Tombol kembali**: `.crumb` (global) jadi tombol pil berikon panah (panah lewat CSS mask, jadi teks di TSX tanpa "←"), border halus, hover amber, panah bergeser. Dipakai di Checkout ("Ubah kursi"), halaman film ("Semua film"), detail segera tayang ("Segera tayang"). Di checkout, tombol ada di baris yang sama dengan langkah 1-2-3 (`.co-nav`).
- **Latar masuk/daftar**: diganti dari satu gambar Godzilla yang gelap menjadi **dinding poster miring** (5 kolom, bergerak pelan naik-turun berselang-seling, kecepatan berbeda) dari semua poster film (`wallPosters()` di `lib/data.ts`, dikirim dari `app/masuk/page.tsx` dan `app/daftar/page.tsx` ke `AuthForm`). Ada cahaya amber dan biru lembut, gradasi gelap di kiri agar teks terbaca, kartu kaca berlogo VIIIVIV. HP: 3 kolom di belakang kartu. `prefers-reduced-motion`: tidak bergerak.
- Diuji: TypeScript lolos; salinan statis halaman dirender di Chromium lokal (bukan aplikasi asli, font cadangan) untuk memeriksa tata letak masuk, daftar, HP, dan tombol kembali.
- File: `components/AuthForm.tsx`, `app/masuk/page.tsx`, `app/daftar/page.tsx`, `lib/data.ts`, `components/Checkout.tsx`, `app/film/[id]/page.tsx`, `app/segera-tayang/[id]/page.tsx`, `app/globals.css`.

## 17. Iterasi 8: film otomatis dari TMDB (4 Des 2026)
Pertanyaan user: bisakah film diambil otomatis (seperti bioskop biasa) tanpa kita menambah satu per satu? Jawab: **bisa**, dibuat **opsional**: tanpa `TMDB_TOKEN` situs berjalan persis seperti sebelumnya (diuji: 14 film manual + 4 segera tayang).

### Cara kerja
- `scripts/sync-films.mjs` memanggil TMDB (region `ID`, bahasa `id-ID`): `/movie/now_playing` (maks. 12 film), `/movie/upcoming` (maks. 10), detail tiap film (durasi, genre, sinopsis, sertifikasi usia, backdrop tanpa teks), lalu menulis `lib/films.generated.json`. Gagal jaringan/kunci salah tidak menggagalkan build, daftar lama dipertahankan.
- `lib/data.ts` menggabungkan: **film hasil sinkron di depan + daftar manual** (`MANUAL_MOVIES`). Judul yang sama tidak dobel (versi manual yang dikurasi menang). `UPCOMING` = manual + otomatis. Kosongkan `MANUAL_MOVIES`/`MANUAL_UPCOMING` kalau mau 100% otomatis.
- Gambar TMDB tidak diunduh, ditampilkan langsung dari `image.tmdb.org` lewat pembantu `posterSrc`, `posterSrcSet`, `bgSrc` (poster lokal `/posters/slug` tetap jalan). Semua komponen sudah memakai pembantu itu (Poster, HeroCarousel, ComingPoster, AuthForm, Checkout, SeatPicker, TicketView, halaman film, akun, segera tayang).
- **Jadwal tayang dibuat otomatis oleh situs** (mulai ~10:00, jarak = durasi + 25 menit, selesai sebelum 23:15, studio dari hash id). TMDB hanya menyediakan data film, **tidak ada jadwal per bioskop**; API resmi jadwal XXI/CGV tidak tersedia publik.
- **Arsip:** film yang turun layar disimpan 60 hari di `archive` agar tiket lama tetap bisa dibuka (tidak 404). Setelah itu hilang dari katalog.
- Banner beranda dibatasi 10 film pertama. Footer menampilkan atribusi TMDB hanya jika ada data otomatis (`TMDB_ACTIVE`). Tambahkan logo resmi TMDB dari halaman brand mereka kalau ingin lebih sesuai ketentuan.

### Pasang (user)
1. Daftar di themoviedb.org, lalu Settings > API > buat kunci (jenis Developer), salin **API Read Access Token**.
2. `.env.local`: `TMDB_TOKEN=...` (opsional `TMDB_REGION=ID`, `TMDB_LANGUAGE=id-ID`).
3. `package.json` > scripts tambah: `"sync:films": "node --env-file=.env.local scripts/sync-films.mjs"` dan `"prebuild": "node scripts/sync-films.mjs"`.
4. Jalankan `npm run sync:films`, lalu restart `npm run dev`. Di Vercel: tambah `TMDB_TOKEN` di Environment Variables (prebuild jalan otomatis saat build).
5. Pembaruan harian di Vercel: buat Deploy Hook, simpan sebagai secret GitHub `VERCEL_DEPLOY_HOOK`, pakai `.github/workflows/refresh-films.yml` (03:00 WIB). Alternatif: cron-job.org memanggil hook yang sama.

### Catatan penting
- **Lisensi TMDB:** API gratis untuk penggunaan **non-komersial**; situs yang menjual tiket sungguhan butuh lisensi komersial dari TMDB. Atribusi wajib (sudah ada teksnya).
- Terjemahan Indonesia kadang kosong untuk film baru, sinopsis jatuh ke bahasa Inggris. Sertifikasi usia Indonesia sering kosong, jatuh ke peta AS (PG=SU, PG-13=13+, R=17+), bawaan 13+. Genre dipetakan ke chip situs (Aksi, Animasi, Horor, Romansa, Komedi, Fiksi Ilmiah, Drama, Fantasi).
- Warna sorot film otomatis dipilih dari genre (bukan dari poster).
- Diuji dengan **data TMDB tiruan** (sandbox tidak bisa menjangkau TMDB): 22 tes sinkron (saringan, urutan, backdrop tanpa teks, rating, jam tayang tanpa tumpang tindih, arsip, token Bearer/api_key) dan 15 tes penggabungan data; TypeScript lolos dengan JSON kosong maupun berisi. **Belum diuji dengan API asli**; kalau ada pesan galat saat sinkron, kirim ke saya.
- File baru: `scripts/sync-films.mjs`, `lib/films.generated.json`, `.github/workflows/refresh-films.yml`. Diubah: `lib/data.ts`, `components/{Poster,HeroCarousel,ComingPoster,AuthForm,Checkout,SeatPicker,TicketView}.tsx`, `app/{page,layout}.tsx`, `app/akun/page.tsx`, `app/film/[id]/page.tsx`, `app/segera-tayang/[id]/page.tsx`, `app/globals.css`.

## 9. Cara melanjutkan di akun lain
Tempel isi file ini ke chat baru, lalu kirim ulang file yang relevan: `components/TicketView.tsx`, `app/ticket/[code]/page.tsx`, `app/globals.css`, dan file lain yang ingin diubah.
