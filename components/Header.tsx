import Link from 'next/link';
import SearchBox from './SearchBox';
import UserMenu from './UserMenu';
import { getCurrentUser } from '@/lib/auth';

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link href="/" className="brand" aria-label="VIIIVIV, beranda">
          <span className="brand-mark" aria-hidden="true">
            <svg className="brand-star" width="11" height="11" viewBox="0 0 24 24">
              <path fill="currentColor" d="M12 1.6l3 6.8 7.4.7-5.6 4.9 1.7 7.2L12 17.4l-6.5 3.8 1.7-7.2L1.6 9.1l7.4-.7z" />
            </svg>
            <b>B</b>
          </span>
          <span className="brand-num" aria-hidden="true">VIIIVIV</span>
        </Link>
        <nav className="hd-nav" aria-label="Menu utama">
          <Link href="/">Beranda</Link>
          <Link href="/#film">Sedang tayang</Link>
          <Link href="/segera-tayang">Segera tayang</Link>
          <Link href="/#segera">Jadwal terdekat</Link>
        </nav>
        <div className="hd-right">
          <SearchBox />
          {user ? (
            <UserMenu name={user.name} email={user.email} />
          ) : (
            <div className="hd-auth">
              <Link href="/masuk" className="hd-login">Masuk</Link>
              <Link href="/daftar" className="hd-signup">Daftar</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
