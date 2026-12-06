import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import ClaimForm from '@/components/ClaimForm';
import LogoutButton from '@/components/LogoutButton';
import { getCurrentUser } from '@/lib/auth';
import { bookingCodesOf } from '@/lib/users';
import { withDb } from '@/lib/store';
import { bgSrc, dateParts, daysUntil, parseShowId, posterSrc, posterSrcSet, rp, type Show } from '@/lib/data';
import { sortSeats } from '@/lib/layout';
import './akun.css';

export const metadata: Metadata = { title: 'Tiket saya — VIIIVIV' };
export const dynamic = 'force-dynamic';

type Row = { b: { code: string; seats: string[]; total: number }; show: Show; end: number };

function status(x: Row, now: number): { t: string; k: 'live' | 'today' | 'soon' | 'done' } {
  if (x.end < now) return { t: 'Selesai', k: 'done' };
  if (x.show.startsAt <= now) return { t: 'Sedang tayang', k: 'live' };
  const d = daysUntil(x.show.date);
  if (d === 0) {
    const mins = Math.max(1, Math.round((x.show.startsAt - now) / 60000));
    return { t: mins < 60 ? `${mins} menit lagi` : `${Math.floor(mins / 60)} jam lagi`, k: 'today' };
  }
  if (d === 1) return { t: 'Besok', k: 'soon' };
  return { t: `${d} hari lagi`, k: 'soon' };
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function Seats({ seats }: { seats: string[] }) {
  return (
    <ul className="acx-seats" aria-label="Kursi">
      {sortSeats(seats).map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ul>
  );
}

function TicketCard({ x, now, old }: { x: Row; now: number; old?: boolean }) {
  const m = x.show.movie;
  const st = status(x, now);
  return (
    <Link href={`/ticket/${x.b.code}`} className={`acx-tk${old ? ' old' : ''}`}>
      <div className="acx-tk-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="acx-tk-poster" src={posterSrc(m.poster, 240)} srcSet={posterSrcSet(m.poster)} sizes="88px" alt="" width={88} height={132} loading="lazy" />
        <div className="acx-tk-body">
          <span className={`acx-chip ${st.k}`}>{st.t}</span>
          <b>{m.title}</b>
          <span className="acx-when">
            {dateParts(x.show.date).long} · <em>{x.show.time}</em>
          </span>
          <span className="acx-where">{m.studio}</span>
          <Seats seats={x.b.seats} />
        </div>
      </div>
      <div className="acx-tk-stub">
        <small>Kode booking</small>
        <code>{x.b.code}</code>
        <span className="acx-tk-total">{rp(x.b.total)}</span>
        <span className="acx-tk-go">
          Buka tiket <Arrow />
        </span>
      </div>
    </Link>
  );
}

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/masuk?next=/akun');

  const codes = new Set(await bookingCodesOf(user.id));
  const all = await withDb((db) => db.bookings.filter((b) => codes.has(b.code)));
  const now = Date.now();

  const items: Row[] = all
    .map((b) => ({ b, show: parseShowId(b.showId) }))
    .filter((x): x is { b: (typeof all)[number]; show: Show } => !!x.show)
    .map((x) => ({ ...x, end: x.show.startsAt + x.show.movie.duration * 60000 }))
    .sort((a, b) => a.show.startsAt - b.show.startsAt);
  const upcoming = items.filter((x) => x.end >= now);
  const past = items.filter((x) => x.end < now).reverse();
  const spent = items.reduce((t, x) => t + x.b.total, 0);

  const first = user.name.split(' ')[0];
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const next = upcoming[0];
  const rest = upcoming.slice(1);
  const nx = next ? status(next, now) : null;

  return (
    <div className="wrap acx">
      <header className="acx-head">
        <div className="acx-who">
          <span className="acx-av" aria-hidden="true">{initials || 'U'}</span>
          <div>
            <span className="eyebrow">Akun saya</span>
            <h1>Halo, {first}.</h1>
            <p>{user.email} · {user.phone}</p>
          </div>
        </div>
        <LogoutButton className="btn btn-line">Keluar</LogoutButton>
      </header>

      <ul className="acx-stats" aria-label="Ringkasan">
        <li><b>{upcoming.length}</b><span>Tiket aktif</span></li>
        <li><b>{past.length}</b><span>Film ditonton</span></li>
        <li><b>{rp(spent)}</b><span>Total pemesanan</span></li>
      </ul>

      {next && nx ? (
        <section className="acx-next" style={{ '--tint': next.show.movie.tint } as CSSProperties} aria-label="Tiket berikutnya">
          <div className="acx-next-bg" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bgSrc(next.show.movie.poster)} alt="" />
          </div>
          <Link href={`/ticket/${next.b.code}`} className="acx-next-poster" aria-label={`Tiket ${next.show.movie.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterSrc(next.show.movie.poster, 480)} srcSet={posterSrcSet(next.show.movie.poster)} sizes="(max-width: 700px) 150px, 210px" alt={`Poster ${next.show.movie.title}`} width={480} height={720} />
          </Link>
          <div className="acx-next-body">
            <div className="acx-next-top">
              <span className="eyebrow">Tiket berikutnya</span>
              <span className={`acx-chip ${nx.k}`}>{nx.t}</span>
            </div>
            <h2>{next.show.movie.title}</h2>
            <p className="acx-next-meta">
              {dateParts(next.show.date).long} · <em>{next.show.time}</em> · {next.show.movie.studio}
            </p>
            <Seats seats={next.b.seats} />
            <div className="acx-next-foot">
              <div className="acx-code">
                <small>Kode booking</small>
                <code>{next.b.code}</code>
              </div>
              <Link href={`/ticket/${next.b.code}`} className="btn btn-ember">
                Buka tiket <Arrow />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="acx-empty">
          <h2>Belum ada tiket</h2>
          <p>Pilih film dan jam tayang, tiket Anda akan muncul di sini.</p>
          <Link href="/#film" className="btn btn-ember">Lihat film</Link>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="acx-up">
          <h2 id="acx-up" className="acx-h">Tiket lainnya <span>{rest.length}</span></h2>
          <div className="acx-list">{rest.map((x) => <TicketCard key={x.b.code} x={x} now={now} />)}</div>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="acx-past">
          <h2 id="acx-past" className="acx-h">Riwayat <span>{past.length}</span></h2>
          <div className="acx-list">{past.map((x) => <TicketCard key={x.b.code} x={x} now={now} old />)}</div>
        </section>
      )}

      <section aria-labelledby="acx-add" className="acx-add ac-add">
        <div>
          <h2 id="acx-add">Punya tiket yang belum muncul?</h2>
          <p>Tiket yang dipesan sebelum punya akun bisa ditambahkan dengan kode booking dan nomor WhatsApp pemesan.</p>
        </div>
        <ClaimForm />
      </section>
    </div>
  );
}