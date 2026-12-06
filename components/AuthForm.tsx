'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { posterSrc, posterSrcSet } from '@/lib/data';

const COLS = 5;

/** Bagi poster ke beberapa kolom, lalu ulang agar jalur panjang dan bisa berputar mulus (daftar digandakan, lalu digeser setengahnya). */
function buildColumns(posters: string[]) {
  const cols: string[][] = Array.from({ length: COLS }, () => []);
  posters.forEach((p, i) => cols[i % COLS].push(p));
  return cols.map((c, k) => {
    const base = c.length ? c : posters;
    const list: string[] = [];
    while (list.length < 6) list.push(...base.slice(k % base.length), ...base.slice(0, k % base.length));
    const half = list.slice(0, 6);
    return [...half, ...half];
  });
}

type Props = { mode: 'login' | 'register'; next: string; posters: string[] };

export default function AuthForm({ mode, next, posters }: Props) {
  const router = useRouter();
  const reg = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const cols = buildColumns(posters);
  const other = `${reg ? '/masuk' : '/daftar'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(reg ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reg ? { name, email, phone, password } : { email, password }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(d.error ?? 'Terjadi kesalahan, coba lagi.');
        setBusy(false);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setErr('Koneksi bermasalah, coba lagi.');
      setBusy(false);
    }
  }

  return (
    <div className="au">
      <div className="au-art" aria-hidden="true">
        <i className="au-glow a" />
        <i className="au-glow b" />
        <div className="au-wall">
          {cols.map((col, c) => (
            <div className="au-col" key={c}>
              <div className="au-track" style={{ ['--dur' as string]: `${64 + c * 9}s`, animationDelay: `${-c * 7}s` } as React.CSSProperties}>
                {col.map((src, n) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={n}
                    className="au-post"
                    src={posterSrc(src, 240)}
                    srcSet={posterSrcSet(src)}
                    sizes="190px"
                    width={240}
                    height={360}
                    alt=""
                    loading={n < 4 ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="au-shade" />
      </div>

      <div className="wrap au-in">
        <div className="au-copy">
          <span className="au-kicker">VIIIVIV Cinema</span>
          <h1>{reg ? 'Buat akun, mulai nonton.' : 'Selamat datang kembali.'}</h1>
          <ul>
            <li>Pilih kursi sendiri dari denah studio</li>
            <li>Lihat pandangan 3D ke layar sebelum memesan</li>
            <li>Semua tiket tersimpan rapi di akun Anda</li>
          </ul>
        </div>

        <form className="au-card" onSubmit={submit} noValidate>
          <Link href="/" className="au-brand" aria-label="VIIIVIV, beranda">
            <span className="brand-mark" aria-hidden="true">
              <svg className="brand-star" width="11" height="11" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 1.6l3 6.8 7.4.7-5.6 4.9 1.7 7.2L12 17.4l-6.5 3.8 1.7-7.2L1.6 9.1l7.4-.7z" />
              </svg>
              <b>B</b>
            </span>
            <span>VIIIVIV</span>
          </Link>
          <h2>{reg ? 'Daftar akun' : 'Masuk'}</h2>
          <p className="au-sub">
            {next.startsWith('/show') || next.startsWith('/checkout') ? 'Masuk dulu untuk memilih kursi dan memesan tiket.' : reg ? 'Gratis, hanya butuh satu menit.' : 'Masuk untuk memesan dan melihat tiket Anda.'}
          </p>

          {reg && (
            <div className="au-field">
              <label htmlFor="au-name">Nama lengkap</label>
              <input id="au-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={60} placeholder="Sesuai identitas" />
            </div>
          )}
          <div className="au-field">
            <label htmlFor="au-email">Email</label>
            <input id="au-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="nama@email.com" />
          </div>
          {reg && (
            <div className="au-field">
              <label htmlFor="au-phone">Nomor WhatsApp</label>
              <input id="au-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" required placeholder="08xxxxxxxxxx" />
            </div>
          )}
          <div className="au-field">
            <label htmlFor="au-pass">Kata sandi</label>
            <div className="au-pw">
              <input id="au-pass" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={reg ? 'new-password' : 'current-password'} required minLength={reg ? 8 : 1} maxLength={72} placeholder={reg ? 'Minimal 8 karakter' : 'Kata sandi Anda'} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                {show ? 'Sembunyi' : 'Lihat'}
              </button>
            </div>
          </div>

          {err && <p className="au-err" role="alert">{err}</p>}

          <button className="au-submit" type="submit" disabled={busy}>
            {busy ? 'Memproses…' : reg ? 'Daftar dan lanjut' : 'Masuk'}
          </button>

          <p className="au-alt">
            {reg ? 'Sudah punya akun?' : 'Belum punya akun?'} <Link href={other}>{reg ? 'Masuk' : 'Daftar gratis'}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
