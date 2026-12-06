import Link from 'next/link';
import Poster from '@/components/Poster';
import HeroCarousel, { type Slide } from '@/components/HeroCarousel';
import ComingPoster from '@/components/ComingPoster';
import { UPCOMING, daysUntil, releaseLabel, untilLabel } from '@/lib/data';
import { MOVIES, addDays, dateParts, durationLabel, nextShowings, startsAt, todayJakarta } from '@/lib/data';

export const dynamic = 'force-dynamic'; // jadwal bergantung pada tanggal hari ini

type SP = Promise<{ q?: string | string[]; genre?: string | string[] }>;
const one = (v?: string | string[]) => ((Array.isArray(v) ? v[0] : v) ?? '').trim();

const Ic = ({ children }: { children: React.ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const FEATS = [
  { icon: <Ic><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></Ic>, t: 'Pilih kursi dari denah', d: 'Lihat kursi yang kosong secara langsung dan pilih sendiri posisinya.' },
  { icon: <Ic><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Ic>, t: 'Pandangan 3D dari kursi', d: 'Tekan lama sebuah kursi untuk melihat layar dari sudut duduknya.' },
  { icon: <Ic><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18h2" /></Ic>, t: 'Tiket QR dan rute ke kursi', d: 'Setelah bayar, tiket langsung jadi lengkap dengan petunjuk jalan.' },
];

function dayLabel(date: string) {
  const today = todayJakarta();
  if (date === today) return 'Hari ini';
  if (date === addDays(today, 1)) return 'Besok';
  const p = dateParts(date);
  return `${p.weekday} ${p.day}`;
}

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 60);
  const genres = [...new Set(MOVIES.map((m) => m.genre))];
  const genre = genres.includes(one(sp.genre)) ? one(sp.genre) : '';

  const needle = q.toLowerCase();
  const list = MOVIES.filter(
    (m) =>
      (!genre || m.genre === genre) &&
      (!needle || [m.title, m.genre, m.synopsis, String(m.year)].some((t) => t.toLowerCase().includes(needle))),
  );

  const slides: Slide[] = MOVIES.slice(0, 10).map((m) => ({
    id: m.id,
    title: m.title,
    genre: m.genre,
    year: m.year,
    rating: m.rating,
    duration: durationLabel(m.duration),
    synopsis: m.synopsis,
    studio: m.studio,
    poster: m.poster,
    tint: m.tint,
    focus: m.focus,
    shows: nextShowings(m, 2).map((s) => ({ showId: s.showId, time: s.time, day: dayLabel(s.date) })),
  }));

  // jadwal terdekat dari semua film, urut waktu mulai
  const upcoming = MOVIES.flatMap((m) =>
    nextShowings(m, 1).map((s) => ({ movie: m, ...s, at: startsAt(s.date, s.time) })),
  )
    .sort((a, b) => a.at - b.at)
    .slice(0, 6);

  const soon = [...UPCOMING].filter((u) => daysUntil(u.releaseDate) >= 0).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));

  return (
    <>
      <h1 className="sr-only">VIIIVIV, pesan tiket dan pilih kursi</h1>

      {!q && (
        <div className="wrap hm-hero-wrap">
          <HeroCarousel slides={slides} />
        </div>
      )}

      {!q && (
        <section className="wrap hm-feat-wrap" aria-label="Keunggulan">
          <ul className="hm-feat">
            {FEATS.map((f) => (
              <li key={f.t}>
                <span className="hm-feat-ico">{f.icon}</span>
                <div>
                  <b>{f.t}</b>
                  <p>{f.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="wrap hm-chips-wrap" id="genre" aria-label="Genre">
        <div className="hm-chips">
          <Link href="/#film" className={`hm-chip${!genre && !q ? ' on' : ''}`} aria-current={!genre && !q ? 'true' : undefined}>
            Semua
          </Link>
          {genres.map((g) => (
            <Link key={g} href={`/?genre=${encodeURIComponent(g)}#film`} className={`hm-chip${genre === g ? ' on' : ''}`} aria-current={genre === g ? 'true' : undefined}>
              {g}
            </Link>
          ))}
        </div>
      </nav>

      <div className="wrap hm-main">
        <section id="film" aria-labelledby="film-h">
          <div className="hm-head">
            <h2 id="film-h">{q ? `Hasil untuk “${q}”` : genre || 'Sedang tayang'}</h2>
            <span className="hm-count">
              {list.length} film
              {q && (
                <>
                  {' · '}
                  <Link href="/#film" className="hm-clear">Hapus pencarian</Link>
                </>
              )}
            </span>
          </div>

          {list.length === 0 ? (
            <div className="panel">
              <h2>Film tidak ditemukan</h2>
              <p>Coba kata kunci lain, atau lihat semua film yang sedang tayang.</p>
              <Link href="/#film" className="btn btn-ember">Lihat semua film</Link>
            </div>
          ) : (
            <div className="hm-grid">
              {list.map((m, idx) => (
                <article key={m.id} className="hm-card">
                  <Link href={`/film/${m.id}`} className="poster-link hm-poster" aria-label={`Detail film ${m.title}`}>
                    <Poster movie={m} sizes="(max-width: 600px) 46vw, (max-width: 1000px) 22vw, 190px" priority={!!q && idx < 2} />
                    <span className="hm-tag">{m.genre}</span>
                    <span className="hm-age">{m.rating}</span>
                  </Link>
                  <h3><Link href={`/film/${m.id}`}>{m.title}</Link></h3>
                  <p>{m.year} · {durationLabel(m.duration)}</p>
                  <div className="hm-times">
                    {nextShowings(m, 2).map((s) => (
                      <Link key={s.showId} href={`/show/${s.showId}`} prefetch={false} className="hm-time">
                        {s.time}
                        <small>{dayLabel(s.date)}</small>
                      </Link>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {upcoming.length > 0 && (
          <aside className="hm-side" id="segera" aria-labelledby="segera-h">
            <div className="hm-panel">
              <div className="hm-head">
                <h2 id="segera-h">Segera mulai</h2>
              </div>
              <div className="hm-rows">
                {upcoming.map((u) => (
                  <Link key={u.showId} href={`/show/${u.showId}`} prefetch={false} className="hm-row">
                    <span className="hm-th"><Poster movie={u.movie} sizes="56px" /></span>
                    <span className="hm-info">
                      <b>{u.movie.title}</b>
                      <small>{dayLabel(u.date)} · {u.movie.studio}</small>
                    </span>
                    <span className="hm-go">{u.time}</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {!q && !genre && soon.length > 0 && (
        <section className="wrap hm-soon" aria-labelledby="soon-h">
          <div className="hm-head">
            <h2 id="soon-h">Segera tayang</h2>
            <Link href="/segera-tayang" className="hm-clear">Lihat semua</Link>
          </div>
          <div className="hm-soon-row">
            {soon.map((u) => (
              <Link key={u.id} href={`/segera-tayang/${u.id}`} className="hm-soon-card">
                <ComingPoster film={u} />
                <b>{u.title}</b>
                <small>{releaseLabel(u.releaseDate).short} · {untilLabel(u.releaseDate)}</small>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
