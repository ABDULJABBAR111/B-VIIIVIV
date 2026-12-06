'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HOLD_SECONDS, priceOf, sortSeats, tierOf } from '@/lib/layout';
import { PAYMENT_METHODS, dateParts, parseShowId, rp, posterSrc } from '@/lib/data';

type Hold = { showId: string; seats: string[]; expiresAt: number; total: number };
type State = 'loading' | 'ready' | 'expired' | 'done';

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const Ic = ({ children, size = 22 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const WALLET = (
  <Ic>
    <path d="M3 7a2 2 0 0 1 2-2h13v4" />
    <path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3" />
    <path d="M21 9h-4a2 2 0 0 0 0 4h4z" />
  </Ic>
);

/** Ikon dan keterangan singkat tiap metode (ikon netral, bukan logo merek). */
const METHOD_INFO: Record<string, { sub: string; icon: ReactNode }> = {
  QRIS: { sub: 'Semua aplikasi pembayaran', icon: <Ic><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18h2" /></Ic> },
  GoPay: { sub: 'Dompet digital', icon: WALLET },
  ShopeePay: { sub: 'Dompet digital', icon: WALLET },
  'Virtual Account BCA': { sub: 'Transfer bank', icon: <Ic><path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" /></Ic> },
  'Kartu Kredit/Debit': { sub: 'Kartu kredit atau debit', icon: <Ic><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h3" /></Ic> },
};

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

export default function Checkout({ holdId }: { holdId: string }) {
  const router = useRouter();
  const [hold, setHold] = useState<Hold | null>(null);
  const [state, setState] = useState<State>('loading');
  const [left, setLeft] = useState(HOLD_SECONDS);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const stateRef = useRef<State>('loading');
  stateRef.current = state;

  useEffect(() => {
    fetch(`/api/hold?id=${encodeURIComponent(holdId)}`, { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) return setState('expired');
        const d = (await r.json()) as Hold;
        setHold(d);
        setLeft(Math.max(0, Math.ceil((d.expiresAt - Date.now()) / 1000)));
        setState('ready');
      })
      .catch(() => setState('expired'));
  }, [holdId]);

  // isi nama dan nomor dari akun yang sedang masuk
  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.user) return;
        setName((n) => n || d.user.name);
        setPhone((p) => p || d.user.phone);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hold) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((hold.expiresAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && stateRef.current !== 'done') setState('expired');
    }, 1000);
    return () => clearInterval(t);
  }, [hold]);

  const show = hold ? parseShowId(hold.showId) : null;

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!hold || busy) return;
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holdId, name, phone, method }),
        signal: AbortSignal.timeout(30000), // jangan menggantung selamanya kalau server lambat
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error ?? 'Pembayaran gagal.');
        if (res.status === 410) setState('expired');
        setBusy(false);
        return;
      }
      sessionStorage.removeItem(`hold:${hold.showId}`);
      // tautkan tiket ke akun supaya muncul di "Tiket saya" (kalau gagal, tiket tetap jadi)
      fetch('/api/account/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: d.code }),
        keepalive: true, // tetap jalan di latar belakang walau halaman sudah pindah, tidak perlu ditunggu
      }).catch(() => {});
      setState('done'); // layar sukses sebentar, lalu pindah ke tiket
      await wait(900);
      router.replace(`/ticket/${d.code}`);
    } catch (e) {
      const slow = (e as Error)?.name === 'TimeoutError' || (e as Error)?.name === 'AbortError';
      setErr(slow ? 'Server lambat merespons. Cek menu "Tiket saya" untuk memastikan pesanan Anda, atau coba lagi.' : 'Koneksi bermasalah, coba lagi.');
      setBusy(false);
    }
  }

  /* ---------- memuat ---------- */
  if (state === 'loading') {
    return (
      <div className="wrap co" aria-busy="true" aria-label="Memuat pesanan">
        <div className="co-main">
          <div className="co-skel" style={{ height: 120 }} />
          <div className="co-skel" style={{ height: 200 }} />
          <div className="co-skel" style={{ height: 280 }} />
        </div>
        <div className="co-side">
          <div className="co-skel" style={{ height: 360 }} />
        </div>
      </div>
    );
  }

  /* ---------- waktu habis ---------- */
  if (state === 'expired' || !hold || !show) {
    return (
      <div className="wrap" style={{ padding: '72px 0 96px' }}>
        <div className="co-expired">
          <span className="co-expired-ic">
            <Ic size={30}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ic>
          </span>
          <p className="eyebrow">Waktu habis</p>
          <h2>Kursi sudah dilepas</h2>
          <p>Pemesanan hanya ditahan 5 menit. Silakan pilih kursi lagi, kursi yang sama mungkin masih tersedia.</p>
          <Link href={hold ? `/show/${hold.showId}` : '/'} className="btn btn-ember">
            Pilih kursi lagi
          </Link>
        </div>
      </div>
    );
  }

  const seats = sortSeats(hold.seats);
  const dp = dateParts(show.date);
  const low = left <= 60;
  const frac = Math.min(1, left / HOLD_SECONDS);

  return (
    <>
      <div className="wrap co">
        <form className="co-main" onSubmit={pay}>
          <div className="co-top">
            <div className="co-nav">
              <Link href={`/show/${hold.showId}`} className="crumb">Ubah kursi</Link>
              <ol className="co-steps" aria-label="Langkah pemesanan">
                <li className="done">Pilih kursi</li>
                <li className="on" aria-current="step">Pembayaran</li>
                <li>Tiket</li>
              </ol>
            </div>
            <h1>Pembayaran</h1>
            <p className="co-lead">Lengkapi data pemesan dan pilih cara membayar.</p>
          </div>

          <div className={`co-timer${low ? ' low' : ''}`} role="timer" aria-live="off">
            <div className="co-ringwrap">
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <circle className="co-ring-bg" cx="32" cy="32" r={RING_R} />
                <circle className="co-ring" cx="32" cy="32" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - frac)} transform="rotate(-90 32 32)" />
              </svg>
              <span className="co-ring-ic"><Ic size={20}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ic></span>
            </div>
            <div>
              <div className="co-time">{fmt(left)}</div>
              <p>{low ? 'Segera selesaikan pembayaran, kursi akan dilepas otomatis.' : 'Kursi Anda ditahan selama waktu ini.'}</p>
            </div>
          </div>

          <section className="co-card" style={{ ['--d' as string]: '0.05s' } as React.CSSProperties} aria-labelledby="co-h1">
            <h2 id="co-h1"><span className="co-n">1</span>Data pemesan</h2>
            <div className="co-fields">
              <div className="au-field">
                <label htmlFor="name">Nama lengkap</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sesuai identitas" required minLength={2} maxLength={60} autoComplete="name" />
              </div>
              <div className="au-field">
                <label htmlFor="phone">Nomor WhatsApp</label>
                <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" required inputMode="tel" autoComplete="tel" />
              </div>
            </div>
          </section>

          <section className="co-card" style={{ ['--d' as string]: '0.12s' } as React.CSSProperties} aria-labelledby="co-h2">
            <h2 id="co-h2"><span className="co-n">2</span>Metode pembayaran</h2>
            <div className="co-methods" role="radiogroup" aria-label="Metode pembayaran">
              {PAYMENT_METHODS.map((m) => {
                const info = METHOD_INFO[m];
                const on = method === m;
                return (
                  <label key={m} className={`co-method${on ? ' on' : ''}`}>
                    <input type="radio" name="method" value={m} checked={on} onChange={() => setMethod(m)} />
                    <span className="co-mi">{info?.icon ?? WALLET}</span>
                    <span className="co-mt">
                      <b>{m}</b>
                      <small>{info?.sub ?? 'Pembayaran digital'}</small>
                    </span>
                    <i className="co-radio" aria-hidden="true" />
                  </label>
                );
              })}
            </div>
          </section>

          {err && (
            <p className="co-err" role="alert">
              <Ic size={18}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.01" /></Ic>
              {err}
            </p>
          )}

          <div className="co-pay">
            <div className="co-pay-total">
              <small>Total pembayaran</small>
              <b>{rp(hold.total)}</b>
            </div>
            <button className="co-btn" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <i className="co-spin" aria-hidden="true" />
                  Memproses…
                </>
              ) : (
                <>
                  <Ic size={18}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Ic>
                  Bayar sekarang
                </>
              )}
            </button>
          </div>
          <p className="co-note">Kode booking dan tiket QR langsung muncul di akun Anda setelah pembayaran berhasil.</p>
        </form>

        <aside className="co-side" aria-label="Ringkasan pesanan">
          <div className="stub">
            <div className="stub-top">
              <div className="stub-film">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="stub-poster" src={posterSrc(show.movie.poster, 240)} alt="" width={62} height={93} />
                <div>
                  <span className="eyebrow">Pesanan Anda</span>
                  <h2>{show.movie.title}</h2>
                  <p className="sub">{show.movie.studio} · {dp.long} · {show.time}</p>
                </div>
              </div>
            </div>
            <div className="perf" />
            <div className="stub-bottom">
              {seats.map((s) => (
                <div className="sl" key={s}>
                  <b>{s}</b>
                  <span>{tierOf(s[0]).label}</span>
                  <em style={{ fontStyle: 'normal', fontWeight: 600 }}>{rp(priceOf(s))}</em>
                </div>
              ))}
              <div className="total" style={{ marginBottom: 0 }}>
                <span>Total</span>
                <b>{rp(hold.total)}</b>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {state === 'done' && (
        <div className="co-done" role="status" aria-live="polite">
          <div className="co-done-card">
            <svg width="88" height="88" viewBox="0 0 88 88" fill="none" aria-hidden="true">
              <circle className="cd-ring" cx="44" cy="44" r="38" />
              <path className="cd-tick" d="M28 45.5l11 11 21-22" />
            </svg>
            <h2>Pembayaran berhasil</h2>
            <p>Menyiapkan tiket Anda…</p>
          </div>
        </div>
      )}
    </>
  );
}