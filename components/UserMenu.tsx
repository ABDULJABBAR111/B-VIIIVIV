'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import LogoutButton from './LogoutButton';

/** Inisial dari huruf saja (angka dan simbol diabaikan), maksimal dua huruf. */
function initialsOf(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .map((w) => w.match(/\p{L}/u)?.[0]?.toUpperCase() ?? '')
    .filter(Boolean);
  return (letters.length > 1 ? letters[0] + letters[1] : letters[0]) || 'U';
}

const Ic = ({ children }: { children: React.ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export default function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ini = initialsOf(name);
  const first = name.trim().split(/\s+/)[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`um${open ? ' open' : ''}`} ref={box}>
      <button type="button" className="um-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Menu akun ${name}`} onClick={() => setOpen((o) => !o)}>
        <span className="um-av" aria-hidden="true">{ini}</span>
        <span className="um-name">{first}</span>
        <svg className="um-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>

      {open && (
        <div className="um-pop" role="menu">
          <div className="um-who">
            <span className="um-av lg" aria-hidden="true">{ini}</span>
            <div>
              <b>{name}</b>
              <small>{email}</small>
            </div>
          </div>
          <div className="um-list">
            <Link href="/akun" role="menuitem" onClick={() => setOpen(false)}>
              <Ic><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /></Ic>
              Tiket saya
            </Link>
            <Link href="/#film" role="menuitem" onClick={() => setOpen(false)}>
              <Ic><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></Ic>
              Sedang tayang
            </Link>
            <Link href="/segera-tayang" role="menuitem" onClick={() => setOpen(false)}>
              <Ic><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ic>
              Segera tayang
            </Link>
          </div>
          <LogoutButton className="um-out">
            <Ic><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Ic>
            Keluar
          </LogoutButton>
        </div>
      )}
    </div>
  );
}
