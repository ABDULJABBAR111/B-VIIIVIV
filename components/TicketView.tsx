'use client';

import { useEffect, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import SeatMap from './SeatMap';
import { priceOf, routeFor, tierOf } from '@/lib/layout';
import { rp, bgSrc, posterSrc } from '@/lib/data';

type Props = {
  code: string;
  name: string;
  firstName: string;
  seats: string[];
  total: number;
  method: string;
  title: string;
  studio: string;
  dateLong: string;
  time: string;
  /** awalan berkas poster, mis. /posters/deadpool-wolverine */
  poster: string;
  tint: string;
  genre: string;
  rating: string;
  duration: number; // menit
  /** waktu tayang (ms epoch) */
  startsAt: number;
};

const rich = (s: string) =>
  s.split('**').map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>));

const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.display = 'none';
};

/* ---------- hitung mundur ---------- */
function countdown(startsAt: number, duration: number, now: number) {
  const diff = startsAt - now;
  if (diff > 0) {
    const m = Math.floor(diff / 60000);
    const d = Math.floor(m / 1440);
    const h = Math.floor((m % 1440) / 60);
    const mm = m % 60;
    const value = d > 0 ? `${d} hari ${h} jam` : h > 0 ? `${h} jam ${mm} menit` : `${Math.max(1, mm)} menit`;
    return { label: 'Film tayang dalam', value };
  }
  if (now < startsAt + duration * 60000) return { label: 'Status', value: 'Sedang tayang' };
  return { label: 'Status', value: 'Sudah selesai' };
}

/* ---------- file kalender (.ics) ---------- */
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');

function downloadIcs(p: Props) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//B VIIIVIV//Tiket//ID',
    'BEGIN:VEVENT',
    `UID:${p.code}@b-vii-iv-iv`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(p.startsAt)}`,
    `DTEND:${stamp(p.startsAt + p.duration * 60000)}`,
    `SUMMARY:${esc(`Nonton ${p.title}`)}`,
    `LOCATION:${esc(`${p.studio}, B VIIIVIV`)}`,
    `DESCRIPTION:${esc(`Kursi ${p.seats.join(', ')}\nKode booking ${p.code}`)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Film segera dimulai',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tiket-${p.code}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- ikon kecil ---------- */
function Ic({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const INFO: { icon: ReactNode; t: string; d: string }[] = [
  { icon: <Ic><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ic>, t: 'Datang 15 menit lebih awal', d: 'Supaya tidak terburu-buru mencari studio dan kursi.' },
  { icon: <Ic><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18h2" /></Ic>, t: 'Tunjukkan QR atau kode booking', d: 'Di pintu studio. Layar HP sudah cukup, mencetak tidak wajib.' },
  { icon: <Ic><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /></Ic>, t: 'Satu kode untuk semua kursi', d: 'Kode ini berlaku untuk seluruh kursi di tiket Anda.' },
  { icon: <Ic><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></Ic>, t: 'Simpan tangkapan layar', d: 'Berjaga-jaga kalau sinyal di dalam gedung lemah.' },
];

export default function TicketView(p: Props) {
  const [target, setTarget] = useState(p.seats[0]);
  const route = routeFor(target);

  const [now, setNow] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [canShare, setCanShare] = useState(false);
  const [size, setSize] = useState<'ticket' | 'a4'>('ticket');

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30000);
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(''), 2200);
    return () => clearTimeout(id);
  }, [note]);

  const cd = now === null ? null : countdown(p.startsAt, p.duration, now);

  // ukuran cetak dipasang sebagai atribut di <html>, lalu dibersihkan setelah dialog cetak ditutup
  const doPrint = () => {
    const root = document.documentElement;
    root.setAttribute('data-print', size);
    const clear = () => root.removeAttribute('data-print');
    window.addEventListener('afterprint', clear, { once: true });
    window.print();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(p.code);
      setNote('Kode booking disalin');
    } catch {
      setNote('Gagal menyalin, salin manual ya');
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: `Tiket ${p.title}`, text: `${p.title} · ${p.dateLong}, ${p.time} · Kursi ${p.seats.join(', ')}`, url: window.location.href });
    } catch {
      /* dibatalkan */
    }
  };

  return (
    <>
      {/* ===== hero konfirmasi (tidak ikut tercetak) ===== */}
      <header className="tk-hero no-print" style={{ '--tint': p.tint } as CSSProperties}>
        <div className="tk-hero-bg" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bgSrc(p.poster)} alt="" onError={hideBroken} />
        </div>
        <div className="wrap tk-hero-in">
          <div className="tk-hero-copy">
            <span className="tk-ok">
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
                <circle className="ok-ring" cx="13" cy="13" r="11.5" />
                <path className="ok-tick" d="M7.5 13.5l3.7 3.7 7.3-7.6" />
              </svg>
              Pembayaran berhasil
            </span>
            <h1>
              Selamat menonton, <em>{p.firstName}</em>.
            </h1>
            <p className="tk-sub">
              <b>{p.title}</b>
              <span>{p.dateLong}</span>
              <span>{p.time}</span>
              <span>{p.studio}</span>
            </p>
          </div>
          {cd && (
            <div className="tk-count" aria-live="polite">
              <small>{cd.label}</small>
              <b>{cd.value}</b>
            </div>
          )}
        </div>
      </header>

      <div className="wrap tk-grid">
        {/* ===== kolom kiri: rute, info, pembayaran (tidak ikut tercetak) ===== */}
        <div className="tk-info no-print">
          <section className="map-panel tk-card" aria-label="Rute menuju kursi">
            <h2 className="tk-h">Menuju kursi Anda</h2>
            {p.seats.length > 1 && (
              <div className="seat-tabs" role="tablist" aria-label="Pilih kursi">
                {p.seats.map((s) => (
                  <button key={s} role="tab" aria-selected={s === target} className={s === target ? 'on' : ''} onClick={() => setTarget(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div className="map-scroll route">
              <SeatMap mode="route" mine={p.seats} target={target} />
            </div>
            <div className="route-legend" aria-hidden="true">
              <span><i className="lg-door" />Pintu masuk Anda</span>
              <span><i className="lg-target" />Kursi tujuan</span>
              {p.seats.length > 1 && <span><i className="lg-mine" />Kursi Anda lainnya</span>}
            </div>
            <ol className="steps" key={target}>
              {route.steps.map((s, i) => (
                <li key={i} style={{ animationDelay: `${0.5 + i * 0.7}s` }}>
                  <p>{rich(s)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="tk-card" aria-label="Info penting">
            <h2 className="tk-h">Sebelum berangkat</h2>
            <ul className="tk-tips">
              {INFO.map((x) => (
                <li key={x.t}>
                  <span className="tk-ico">{x.icon}</span>
                  <div>
                    <b>{x.t}</b>
                    <p>{x.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="tk-card" aria-label="Ringkasan pembayaran">
            <h2 className="tk-h">Ringkasan pembayaran</h2>
            <ul className="tk-pay">
              {p.seats.map((s) => (
                <li key={s}>
                  <b>{s}</b>
                  <span>{tierOf(s[0]).label}</span>
                  <em>{rp(priceOf(s))}</em>
                </li>
              ))}
            </ul>
            <div className="tk-pay-total">
              <span>Total dibayar</span>
              <b>{rp(p.total)}</b>
            </div>
            <p className="tk-pay-meta">
              {p.name} · {p.method}
            </p>
          </section>
        </div>

        {/* ===== kolom kanan: tiket + tombol (satu wrapper sticky, jadi tombol selalu bisa diklik) ===== */}
        <aside className="tk-side">
          <div className="print-area">
            <div className="paper">
              <div className="top">
                <div className="tk-film">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="tk-poster" src={posterSrc(p.poster, 480)} alt="" onError={hideBroken} />
                  <div>
                    <span className="eyebrow">Tiket · B VIIIVIV</span>
                    <h2>{p.title}</h2>
                    <span className="tk-genre">
                      {p.genre} · {p.rating}
                    </span>
                  </div>
                </div>
                <div className="fields">
                  <div className="f"><small>Tanggal</small><b>{p.dateLong}</b></div>
                  <div className="f"><small>Jam</small><b>{p.time}</b></div>
                  <div className="f"><small>Studio</small><b>{p.studio}</b></div>
                  <div className="f"><small>Total</small><b>{rp(p.total)}</b></div>
                  <div className="f wide big"><small>Kursi</small><b>{p.seats.join(' · ')}</b></div>
                </div>
              </div>
              <div className="perf" />
              <div className="bottom">
                <QRCodeSVG value={`B-VIIIVIV:${p.code}`} size={92} bgColor="#efe5d0" fgColor="#1d1812" level="M" />
                <div>
                  <div className="code-label">Kode booking</div>
                  <div className="code">{p.code}</div>
                  <div className="who">{p.name} · {p.method}</div>
                </div>
              </div>
            </div>
            <p className="print-only tk-print-note">Tunjukkan QR atau kode ini di pintu studio. Datang 15 menit sebelum film dimulai.</p>
          </div>

          <div className="no-print">
            <div className="tk-size" role="radiogroup" aria-label="Ukuran cetak">
              <span>Ukuran cetak</span>
              <button role="radio" aria-checked={size === 'ticket'} className={size === 'ticket' ? 'on' : ''} onClick={() => setSize('ticket')}>Ukuran tiket</button>
              <button role="radio" aria-checked={size === 'a4'} className={size === 'a4' ? 'on' : ''} onClick={() => setSize('a4')}>A4 penuh</button>
            </div>
            <div className="ticket-actions">
              <button className="btn btn-line" onClick={doPrint}>Cetak tiket</button>
              <Link href="/" className="btn btn-ember">Pesan lagi</Link>
            </div>
            <div className="tk-quick">
              <button onClick={() => downloadIcs(p)}>Simpan ke kalender</button>
              <button onClick={copy}>Salin kode</button>
              {canShare && <button onClick={share}>Bagikan</button>}
            </div>
            <p className="fine" role="status" style={{ color: note ? 'var(--ochre)' : 'var(--mut)' }}>
              {note || 'Tunjukkan QR atau kode ini di pintu studio.'}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
