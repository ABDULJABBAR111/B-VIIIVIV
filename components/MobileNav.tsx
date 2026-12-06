'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Ic = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ITEMS = [
  { href: '/', label: 'Beranda', d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', match: (p: string) => p === '/' || p.startsWith('/film') },
  { href: '/segera-tayang', label: 'Segera', d: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', match: (p: string) => p.startsWith('/segera-tayang') },
  { href: '/akun', label: 'Tiket saya', d: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', match: (p: string) => p.startsWith('/akun') || p.startsWith('/ticket') },
];

/** Tab bawah ala aplikasi bioskop, hanya tampil di layar HP. */
export default function MobileNav() {
  const p = usePathname() ?? '/';
  if (['/masuk', '/daftar', '/show', '/checkout'].some((x) => p.startsWith(x))) return null;
  return (
    <nav className="mnav" aria-label="Navigasi bawah">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={i.match(p) ? 'on' : ''} aria-current={i.match(p) ? 'page' : undefined}>
          <Ic d={i.d} />
          <span>{i.label}</span>
        </Link>
      ))}
    </nav>
  );
}
