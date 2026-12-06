# Bioskop Senja

Sistem pemesanan tiket bioskop dengan pemilihan kursi di denah studio, dibuat dengan Next.js (App Router) + TypeScript.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
# produksi: npm run build && npm start
```

## Alur

1. `/` dan `/film/[id]`: pilih film, tanggal, dan jam.
2. `/show/[showId]`: pilih kursi di denah (maks. 6). Status kursi di-refresh tiap 8 detik.
   Setiap kursi yang dipilih menampilkan **pandangan 3D dari kursi itu ke layar** (WebGL; kamera berjalan dari
   pintu masuk lewat lorong ke kursi; tombol "Perbesar" untuk layar penuh, "Lihat" untuk berpindah antar kursi).
3. `/checkout/[holdId]`: kursi ditahan 5 menit; isi data dan pilih metode bayar (simulasi).
4. `/ticket/[code]`: tiket + QR, dan rute animasi dari pintu masuk ke kursi di denah.

## Struktur

- `lib/layout.ts`: denah, harga per zona, geometri SVG, dan perhitungan rute ke kursi.
- `lib/data.ts`: data film dan jadwal (ganti dengan query database).
- `lib/store.ts`: penyimpanan booking dan hold di `.data/db.json`.
- `app/api/seats|hold|book`: API ketersediaan kursi, penahanan kursi, dan konfirmasi booking.
- `lib/cinema3d.ts`: adegan 3D WebGL (three.js): model kursi, cahaya layar, penonton, bloom, kamera berjalan ke kursi.
- `components/SeatView.tsx`: pembungkus React untuk adegan 3D (dimuat lazy).
- `components/SeatMap.tsx`: denah SVG (mode pilih kursi dan mode rute).

## Menuju produksi

- Ganti `lib/store.ts` dengan database (Supabase/Postgres). Dengan DB, buat unique constraint
  `(show_id, seat)` pada tabel booking agar double-booking mustahil di level database.
  File JSON tidak cocok untuk hosting serverless seperti Vercel (tidak persisten).
- Pembayaran di `app/api/book/route.ts` masih simulasi. Sambungkan ke Midtrans/Xendit dan
  jalankan logika booking dari webhook "pembayaran berhasil".
- Data "kursi terisi" awal di `seedBooked()` (lib/data.ts) hanyalah data demo.
- Tambahkan login/akun bila ingin riwayat pesanan dan membatasi akses halaman tiket.


## Alur pilih kursi (gaya mobile)
- Ketuk kursi untuk memilih (maks 6). Tekan lama (±0,4 dtk) sebuah kursi untuk membuka pandangan 3D layar penuh dari kursi itu.
- Di bottom sheet ada jarak ke layar, sudut pandang, posisi dari tengah, tombol "Ganti kursi" dan "Pesan".
- Kategori: Standar (A–H) dan Recliner (I–J). Ukuran ruang 3D ada di `lib/room.ts`, adegan di `lib/cinema3d.ts`.
