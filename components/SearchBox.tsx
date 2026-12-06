'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

/** Kolom cari di header. Di desktop selalu tampil; di HP berupa ikon yang membuka kolom cari di bawah header. */
export default function SearchBox() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = q.trim();
    router.push(v ? `/?q=${encodeURIComponent(v)}#film` : '/#film');
    setOpen(false);
    input.current?.blur();
  }

  return (
    <div className={`hd-search${open ? ' open' : ''}`}>
      <button
        type="button"
        className="hd-toggle"
        aria-label={open ? 'Tutup pencarian' : 'Cari film'}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          setTimeout(() => input.current?.focus(), 40);
        }}
      >
        <SearchIcon />
      </button>
      <form className="hd-field" role="search" onSubmit={submit}>
        <input
          ref={input}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari film…"
          aria-label="Cari film"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={60}
        />
        <button type="submit" aria-label="Cari">
          <SearchIcon />
        </button>
      </form>
    </div>
  );
}