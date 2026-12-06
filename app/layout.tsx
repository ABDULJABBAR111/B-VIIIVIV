import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/dm-sans';
import './globals.css';
import Header from '@/components/Header';
import MobileNav from '@/components/MobileNav';
import { TMDB_ACTIVE } from '@/lib/data';

export const metadata: Metadata = {
  title: { default: 'VIIIVIV — Pesan tiket & pilih kursi', template: '%s' },
  description: 'Pesan tiket bioskop dan pilih kursi langsung dari denah studio.',
};

// viewport-fit=cover: konten mengisi layar penuh di iPhone berponi, lalu diberi jarak lewat env(safe-area-inset-*)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#060619',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Header />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="wrap ft">
            <div className="ft-brand">
              <span className="brand-mark" aria-hidden="true">
                <svg className="brand-star" width="11" height="11" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M12 1.6l3 6.8 7.4.7-5.6 4.9 1.7 7.2L12 17.4l-6.5 3.8 1.7-7.2L1.6 9.1l7.4-.7z" />
                </svg>
                <b>B</b>
              </span>
              <p>Pesan tiket, pilih kursi sendiri, dan nonton dengan tenang.</p>
            </div>
            <nav className="ft-nav" aria-label="Footer">
              <Link href="/#film">Sedang tayang</Link>
              <Link href="/segera-tayang">Segera tayang</Link>
              <Link href="/#segera">Jadwal terdekat</Link>
              <Link href="/akun">Tiket saya</Link>
            </nav>
            <span className="ft-copy">
              © {new Date().getFullYear()} VIIIVIV. Seluruh hak cipta dilindungi.
              {TMDB_ACTIVE && (
                <>
                  {' '}Data dan gambar film dari <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>. Produk ini menggunakan API TMDB tetapi tidak didukung atau disertifikasi oleh TMDB.
                </>
              )}
            </span>
          </div>
        </footer>
        <MobileNav />
      </body>
    </html>
  );
}