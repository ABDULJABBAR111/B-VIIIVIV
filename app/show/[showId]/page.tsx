import Link from 'next/link';
import { notFound } from 'next/navigation';
import SeatPicker from '@/components/SeatPicker';
import { dateParts, durationLabel, makeShowId, parseShowId, startsAt } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ShowPage({ params }: { params: Promise<{ showId: string }> }) {
  const { showId } = await params;
  const show = parseShowId(showId);
  if (!show) notFound();

  const dp = dateParts(show.date);
  const now = Date.now();

  if (show.startsAt < now) {
    return (
      <div className="wrap" style={{ padding: '72px 0 96px' }}>
        <div className="panel">
          <h2>Jadwal ini sudah dimulai</h2>
          <p>Silakan pilih jadwal lain.</p>
          <Link href={`/film/${show.movie.id}`} className="btn btn-ember">Lihat jadwal</Link>
        </div>
      </div>
    );
  }

  const slots = show.movie.times.map((time) => ({
    time,
    showId: makeShowId(show.movie.id, show.date, time),
    past: startsAt(show.date, time) < now,
  }));

  return (
    <SeatPicker
      key={show.id}
      showId={show.id}
      title={show.movie.title}
      studio={show.movie.studio}
      dateShort={`${dp.weekday} ${dp.day} ${dp.month}`}
      time={show.time}
      art={show.movie.art}
      backHref={`/film/${show.movie.id}`}
      slots={slots}
      info={{
        poster: show.movie.poster,
        genre: show.movie.genre,
        rating: show.movie.rating,
        year: show.movie.year,
        duration: durationLabel(show.movie.duration),
        synopsis: show.movie.synopsis,
        weekday: dp.weekday,
        day: dp.day,
        month: dp.month,
      }}
    />
  );
}
