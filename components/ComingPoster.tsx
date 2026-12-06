import type { Upcoming } from '@/lib/data';
import { posterSrc, posterSrcSet, releaseLabel } from '@/lib/data';

/** Poster film yang belum tayang. Pakai poster asli kalau `poster` diisi, selain itu poster ilustrasi dari judul dan warna. */
export default function ComingPoster({ film, badge = true }: { film: Upcoming; badge?: boolean }) {
  const r = releaseLabel(film.releaseDate);
  if (film.poster) {
    return (
      <div className="poster" style={{ backgroundColor: film.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={posterSrc(film.poster, 480)} srcSet={posterSrcSet(film.poster)} sizes="(max-width: 600px) 46vw, 220px" width={480} height={720} alt={`Poster film ${film.title}`} loading="lazy" decoding="async" draggable={false} />
        {badge && <span className="cs-date"><b>{r.day}</b>{r.month}</span>}
      </div>
    );
  }
  return (
    <div className="poster cs-art" style={{ ['--c1' as string]: film.tint, ['--c2' as string]: film.tint2 } as React.CSSProperties} role="img" aria-label={`Poster ilustrasi film ${film.title}`}>
      <i className="cs-glow" />
      <i className="cs-tex" />
      <span className="cs-genre">{film.genre}</span>
      <b className="cs-title">{film.title}</b>
      <span className="cs-soon">Segera tayang</span>
      {badge && <span className="cs-date"><b>{r.day}</b>{r.month}</span>}
    </div>
  );
}
