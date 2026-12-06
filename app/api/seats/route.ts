import { NextResponse } from 'next/server';
import { parseShowId, seedBooked } from '@/lib/data';
import { withDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

// GET /api/seats?showId=...&holdId=...
// -> { booked: [...], held: [...kursi ditahan orang lain], mine: [...kursi ditahan holdId ini] }
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const showId = q.get('showId') ?? '';
  const holdId = q.get('holdId') ?? '';
  if (!parseShowId(showId)) return NextResponse.json({ error: 'Jadwal tidak ditemukan' }, { status: 404 });

  const data = await withDb((db) => {
    const booked = new Set(seedBooked(showId));
    db.bookings.filter((b) => b.showId === showId).forEach((b) => b.seats.forEach((s) => booked.add(s)));
    const held: string[] = [];
    let mine: string[] = [];
    for (const h of db.holds) {
      if (h.showId !== showId) continue;
      if (h.id === holdId) mine = h.seats;
      else held.push(...h.seats);
    }
    return { booked: [...booked], held, mine };
  });
  return NextResponse.json(data);
}
