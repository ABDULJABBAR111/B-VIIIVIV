import { NextResponse } from 'next/server';
import { parseShowId, seedBooked } from '@/lib/data';
import { HOLD_SECONDS, MAX_SEATS, isValidSeat, priceOf } from '@/lib/layout';
import { newHoldId, withDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

// POST /api/hold  { showId, seats[], holdId? }  -> menahan kursi selama 5 menit
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const showId = String(body?.showId ?? '');
  const seats: string[] = Array.isArray(body?.seats) ? [...new Set<string>(body.seats.map(String))] : [];
  const oldHoldId = String(body?.holdId ?? '');

  const show = parseShowId(showId);
  if (!show) return NextResponse.json({ error: 'Jadwal tidak ditemukan' }, { status: 404 });
  if (show.startsAt < Date.now()) return NextResponse.json({ error: 'Jadwal ini sudah dimulai' }, { status: 400 });
  if (seats.length < 1 || seats.length > MAX_SEATS || !seats.every(isValidSeat))
    return NextResponse.json({ error: `Pilih 1–${MAX_SEATS} kursi yang valid` }, { status: 400 });

  const result = await withDb((db) => {
    const others = db.holds.filter((h) => h.id !== oldHoldId);
    const unavailable = new Set(seedBooked(showId));
    db.bookings.filter((b) => b.showId === showId).forEach((b) => b.seats.forEach((s) => unavailable.add(s)));
    others.filter((h) => h.showId === showId).forEach((h) => h.seats.forEach((s) => unavailable.add(s)));

    const conflict = seats.filter((s) => unavailable.has(s));
    if (conflict.length) return { ok: false as const, conflict };

    const hold = { id: newHoldId(), showId, seats, expiresAt: Date.now() + HOLD_SECONDS * 1000 };
    db.holds = [...others, hold];
    return { ok: true as const, hold };
  });

  if (!result.ok)
    return NextResponse.json({ error: 'Kursi baru saja diambil orang lain', conflict: result.conflict }, { status: 409 });
  return NextResponse.json({ holdId: result.hold.id, expiresAt: result.hold.expiresAt });
}

// GET /api/hold?id=...  -> detail penahanan untuk halaman checkout
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') ?? '';
  const hold = await withDb((db) => db.holds.find((h) => h.id === id) ?? null);
  if (!hold) return NextResponse.json({ error: 'Waktu pemesanan habis atau tidak ditemukan' }, { status: 410 });
  return NextResponse.json({
    showId: hold.showId,
    seats: hold.seats,
    expiresAt: hold.expiresAt,
    total: hold.seats.reduce((t, s) => t + priceOf(s), 0),
  });
}
