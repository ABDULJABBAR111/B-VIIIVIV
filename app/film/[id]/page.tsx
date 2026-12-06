import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import Poster from '@/components/Poster';
import Schedule, { type Day } from '@/components/Schedule';
import { dateParts, durationLabel, getMovie, makeShowId, startsAt, showDates, rp, bgSrc } from '@/lib/data';
import { TIERS } from '@/lib/layout';

export const dynamic = 'force-dynamic';

export default async function FilmPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const movie = getMovie(id);
  if (!movie) notFound();

  const now = Date.now();
  const days: Day[] = showDates(movie, 4).map((date) => {
    const p = dateParts(date);
    return {
      date,
      weekday: p.weekday,
      day: p.day,
      slots: movie.times.map((time) => ({
        time,
        showId: makeShowId(movie.id, date, time),
        past: startsAt(date, time) < now,
      })),
    };
  });
  const from = rp(Math.min(...TIERS.map((t) => t.price)));

  return (
    <div className="film-page" style={{ '--tint': movie.tint, '--focus': movie.focus } as CSSProperties}>
      <div className="film-bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bgSrc(movie.poster)} alt="" />
      </div>

      <div className="wrap film-hero">
        <div className="poster-col">
          <Poster movie={movie} priority sizes="(max-width: 960px) 220px, 300px" />
        </div>
        <div>
          <Link href="/" className="crumb">Semua film</Link>
          <h1>{movie.title}</h1>
          <div className="meta">
            <span className="badge">{movie.rating}</span>
            <span>{movie.genre}</span>
            <span>{movie.year}</span>
            <span>{durationLabel(movie.duration)}</span>
            <span>{movie.studio}</span>
          </div>
          <p className="synopsis">{movie.synopsis}</p>

          <div className="film-tiers" aria-label="Pilihan kursi">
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

          <div className="section-head" style={{ marginBottom: 0 }}>
            <h2 style={{ fontSize: 26 }}>Jadwal</h2>
            <span className="eyebrow">Pilih jam, lalu pilih kursi</span>
          </div>
          <Schedule days={days} studio={movie.studio} fromPrice={from} />
        </div>
      </div>
    </div>
  );
}