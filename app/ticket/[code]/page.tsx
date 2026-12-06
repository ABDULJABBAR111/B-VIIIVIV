import { notFound } from 'next/navigation';
import TicketView from '@/components/TicketView';
import { dateParts, parseShowId } from '@/lib/data';
import { sortSeats } from '@/lib/layout';
import { withDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const booking = await withDb((db) => db.bookings.find((b) => b.code === code.toUpperCase()) ?? null);
  if (!booking) notFound();
  const show = parseShowId(booking.showId);
  if (!show) notFound();

  return (
    <TicketView
      code={booking.code}
      name={booking.name}
      firstName={booking.name.split(' ')[0]}
      seats={sortSeats(booking.seats)}
      total={booking.total}
      method={booking.method}
      title={show.movie.title}
      studio={show.movie.studio}
      dateLong={dateParts(show.date).long}
      time={show.time}
      poster={show.movie.poster}
      tint={show.movie.tint}
      genre={show.movie.genre}
      rating={show.movie.rating}
      duration={show.movie.duration}
      startsAt={show.startsAt}
    />
  );
}
