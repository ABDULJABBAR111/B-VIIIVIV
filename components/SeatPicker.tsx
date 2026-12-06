'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SeatPreview from './SeatPreview';
import { AISLES_AFTER, COLS, MAX_SEATS, ROWS, TIERS, isValidSeat, priceOf, seatCol, sortSeats, tierOf } from '@/lib/layout';
import { rp, type Art, bgSrc } from '@/lib/data';

type Slot = { time: string; showId: string; past: boolean };
type Props = {
  showId: string;
  title: string;
  studio: string;
  dateShort: string;
  time: string;
  art: Art;
  backHref: string;
  slots: Slot[];
  info: {
    poster: string;
    genre: string;
    rating: string;
    year: number;
    duration: string;
    synopsis: string;
    weekday: string;
    day: string;
    month: string;
  };
};

const LONG_PRESS_MS = 380;

export default function SeatPicker({ showId, title, studio, dateShort, time, art, backHref, slots, info }: Props) {
  const router = useRouter();
  const storeKey = `hold:${showId}`;
  const [booked, setBooked] = useState<Set<string>>(new Set());
  const [held, setHeld] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [pressing, setPressing] = useState<string | null>(null);

  const selRef = useRef<string[]>([]);
  const first = useRef(true);
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const origin = useRef({ x: 0, y: 0 });
  selRef.current = selected;

  const load = useCallback(async () => {
    try {
      const holdId = sessionStorage.getItem(storeKey) ?? '';
      const res = await fetch(`/api/seats?showId=${encodeURIComponent(showId)}&holdId=${encodeURIComponent(holdId)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const d = (await res.json()) as { booked: string[]; held: string[]; mine: string[] };
      const b = new Set(d.booked);
      const h = new Set(d.held);
      setBooked(b);
      setHeld(h);
      setLoading(false);
      if (first.current) {
        first.current = false;
        if (d.mine.length) setSelected(d.mine); // kembali dari checkout: pilihan lama dipulihkan
        return;
      }
      const gone = selRef.current.filter((s) => b.has(s) || h.has(s));
      if (gone.length) {
        setSelected(selRef.current.filter((s) => !gone.includes(s)));
        setNotice(`Kursi ${gone.join(', ')} baru saja diambil orang lain.`);
      }
    } catch {
      /* abaikan error jaringan sesaat; polling berikutnya mencoba lagi */
    }
  }, [showId, storeKey]);

  useEffect(() => {
    import('@/lib/cinema3d').catch(() => {}); // prefetch modul 3D
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const toggle = (id: string) => {
    setNotice('');
    if (selected.includes(id)) return setSelected(selected.filter((s) => s !== id));
    if (selected.length >= MAX_SEATS) return setNotice(`Maksimal ${MAX_SEATS} kursi per pemesanan.`);
    setSelected([...selected, id]);
  };

  /* tekan-tahan = lihat pandangan dari kursi; ketuk biasa = pilih kursi */
  const cancelPress = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setPressing(null);
  };
  const onDown = (e: React.PointerEvent, id: string) => {
    fired.current = false;
    origin.current = { x: e.clientX, y: e.clientY };
    setPressing(id);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setPressing(null);
      navigator.vibrate?.(12);
      setPreview(id);
    }, LONG_PRESS_MS);
  };
  const onMove = (e: React.PointerEvent) => {
    if (timer.current && Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 10) cancelPress();
  };
  const onClick = (id: string) => {
    if (fired.current) {
      fired.current = false;
      return;
    }
    toggle(id);
  };

  async function next(seats: string[]) {
    if (!seats.length) return;
    setBusy(true);
    setNotice('');
    try {
      const res = await fetch('/api/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showId, seats, holdId: sessionStorage.getItem(storeKey) ?? '' }),
      });
      const d = await res.json();
      if (res.ok) {
        sessionStorage.setItem(storeKey, d.holdId);
        router.push(`/checkout/${d.holdId}`);
        return;
      }
      setNotice(d.error ?? 'Gagal menahan kursi.');
      if (Array.isArray(d.conflict)) setSelected(seats.filter((s) => !d.conflict.includes(s)));
      load();
    } catch {
      setNotice('Koneksi bermasalah, coba lagi.');
    }
    setBusy(false);
  }

  const bookFromPreview = (id: string) => {
    const list = selected.includes(id) ? selected : [...selected, id];
    setPreview(null);
    if (list.length > MAX_SEATS) return setNotice(`Maksimal ${MAX_SEATS} kursi per pemesanan.`);
    setSelected(list);
    next(list);
  };

  const sorted = sortSeats(selected);
  const total = selected.reduce((t, s) => t + priceOf(s), 0);
  const lastSeat = selected.length ? selected[selected.length - 1] : null;
  const summary = !sorted.length
    ? 'Belum ada kursi'
    : sorted.length === 1
      ? `Baris ${sorted[0][0]} · Kursi ${seatCol(sorted[0])}`
      : `${sorted.length} kursi · ${sorted.join(', ')}`;

  return (
    <div className="sp">
      <div className="sp-in">
        <header className="sp-top">
          <Link href={backHref} className="sp-icon" aria-label="Kembali">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </Link>
          <div className="sp-title">
            <b>{title}</b>
            <span>{studio} · {dateShort}</span>
          </div>
          <span />
        </header>

        <ol className="sp-steps" aria-label="Langkah pemesanan">
          <li className="on" aria-current="step">Pilih kursi</li>
          <li>Pembayaran</li>
          <li>Tiket</li>
        </ol>

        <div className="sp-layout">
          <section className="sp-main" aria-label="Pilih kursi">
            <div className="sp-main-head">
              <div>
                <h1>Pilih kursi Anda</h1>
                <p>Ketuk kursi kosong untuk memilih. Tekan lama untuk melihat pandangan ke layar dari kursi itu.</p>
              </div>
              <div className="sp-legend">
                <span><i className="lg avail" />Tersedia</span>
                <span><i className="lg taken" />Terisi</span>
                <span><i className="lg rec" />Recliner</span>
                <span><i className="lg sel" />Dipilih</span>
              </div>
            </div>

            <nav className="sp-pills" aria-label="Jam tayang">
              {slots.map((s) =>
                s.past ? (
                  <span key={s.showId} className="sp-pill off">{s.time}</span>
                ) : (
                  <Link key={s.showId} href={`/show/${s.showId}`} replace className={`sp-pill${s.time === time ? ' on' : ''}`} aria-current={s.time === time ? 'true' : undefined}>
                    {s.time}
                  </Link>
                ),
              )}
            </nav>

            <div className="sp-screen" aria-hidden="true">
              <svg viewBox="0 0 400 96" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="spDome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#f5920b" stopOpacity=".34" />
                    <stop offset="1" stopColor="#f5920b" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="spArc" x1="0" x2="1">
                    <stop offset="0" stopColor="#ffd9a0" stopOpacity="0" />
                    <stop offset=".5" stopColor="#ffd9a0" stopOpacity="1" />
                    <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M4 66 Q200 -22 396 66 L396 96 L4 96 Z" fill="url(#spDome)" />
                <path d="M4 66 Q200 -22 396 66" fill="none" stroke="url(#spArc)" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              <span>LAYAR</span>
            </div>

            <div className={`sp-grid${loading ? ' loading' : ''}`} role="group" aria-label="Denah kursi">
              {ROWS.map((r) => (
                <div className="sp-row" key={r}>
                  <span className="sp-rl">{r}</span>
                  <div className="sp-seats">
                    {Array.from({ length: COLS }, (_, i) => {
                      const c = i + 1;
                      const id = `${r}${c}`;
                      const isTaken = booked.has(id) || held.has(id);
                      const isSel = selected.includes(id);
                      const tier = tierOf(r);
                      const cls = ['sp-seat', tier.key === 'recliner' ? 'rec' : '', isTaken ? 'taken' : '', isSel ? 'sel' : '', pressing === id ? 'press' : '']
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <span key={id} style={{ display: 'contents' }}>
                          <button
                            type="button"
                            className={cls}
                            aria-label={`Kursi ${id}, ${tier.label}, ${rp(tier.price)}${isTaken ? ', sudah terisi' : ''}`}
                            aria-pressed={isSel}
                            aria-disabled={isTaken || undefined}
                            disabled={isTaken}
                            onPointerDown={(e) => onDown(e, id)}
                            onPointerMove={onMove}
                            onPointerUp={cancelPress}
                            onPointerLeave={cancelPress}
                            onPointerCancel={cancelPress}
                            onClick={() => onClick(id)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              fired.current = true;
                              cancelPress();
                              setPreview(id);
                            }}
                          >
                            {isSel ? c : null}
                          </button>
                          {AISLES_AFTER.includes(c as (typeof AISLES_AFTER)[number]) && <i className="sp-gap" />}
                        </span>
                      );
                    })}
                  </div>
                  <span className="sp-rl">{r}</span>
                </div>
              ))}
            </div>

            <p className="sp-price">
              Standar {rp(TIERS[0].price)} · Recliner {rp(TIERS[1].price)}
            </p>
          </section>

          <aside className="sp-side" aria-label="Info film">
            <div className="sp-film">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bgSrc(info.poster)} alt="" />
              <div className="sp-film-over">
                <span>{info.genre} · {info.rating} · {info.year}</span>
                <h2>{title}</h2>
              </div>
            </div>

            <div className="sp-when">
              <div className="sp-date">
                <small>{info.weekday}</small>
                <b>{info.day}</b>
                <small>{info.month}</small>
              </div>
              <div>
                <b>{time}</b>
                <span>{studio}</span>
              </div>
            </div>

            <div className="sp-tiers">
              {TIERS.map((t) => (
                <div className="tier" key={t.key}>
                  <i className={`tier-sw t-${t.key}`} aria-hidden="true" />
                  <div>
                    <b>{t.label}</b>
                    <small>Baris {t.rows}</small>
                  </div>
                  <em>{rp(t.price)}</em>
                </div>
              ))}
            </div>

            <h3>Sinopsis</h3>
            <p className="sp-syn">{info.synopsis}</p>
            <dl className="sp-facts">
              <div><dt>Durasi</dt><dd>{info.duration}</dd></div>
              <div><dt>Rating usia</dt><dd>{info.rating}</dd></div>
              <div><dt>Studio</dt><dd>{studio}</dd></div>
            </dl>
          </aside>
        </div>
      </div>

      {notice && <div className="sp-toast" role="status">{notice}</div>}

      <div className="sp-bar">
        <div className="sp-bar-in">
          <div className="sp-sel">
            <small>{summary}</small>
            <b>{rp(total)}</b>
          </div>
          {lastSeat && isValidSeat(lastSeat) && (
            <button className="sp-eye" onClick={() => setPreview(lastSeat)} aria-label={`Lihat pandangan dari kursi ${lastSeat}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
            </button>
          )}
          <button className="sp-go" disabled={!selected.length || busy} onClick={() => next(selected)}>
            {busy ? 'Menahan…' : 'Lanjut'}
          </button>
        </div>
      </div>

      {preview && (
        <SeatPreview
          key={preview}
          seat={preview}
          booked={booked}
          held={held}
          art={art}
          title={title}
          poster={info.poster}
          selected={selected}
          onClose={() => setPreview(null)}
          onBook={() => bookFromPreview(preview)}
        />
      )}
    </div>
  );
}