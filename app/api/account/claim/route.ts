import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { linkBooking, normPhone } from '@/lib/users';
import { withDb } from '@/lib/store';

const FRESH_MS = 10 * 60 * 1000;

/**
 * Menautkan tiket ke akun yang sedang masuk.
 * - Tanpa `phone`: hanya untuk booking yang baru dibuat (maks. 10 menit), dipakai otomatis setelah bayar.
 * - Dengan `phone`: harus sama dengan nomor yang dipakai saat memesan (untuk menambah tiket lama).
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Silakan masuk dulu.' }, { status: 401 });

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const code = String(b?.code ?? '').trim().toUpperCase();
  const phone = String(b?.phone ?? '').trim();
  if (!/^[A-Z0-9]{6}$/.test(code)) return NextResponse.json({ error: 'Kode booking harus 6 karakter.' }, { status: 400 });

  const booking = await withDb((db) => db.bookings.find((x) => x.code === code) ?? null);
  if (!booking) return NextResponse.json({ error: 'Kode booking tidak ditemukan.' }, { status: 404 });

  if (phone) {
    if (normPhone(phone) !== normPhone(booking.phone)) {
      return NextResponse.json({ error: 'Nomor WhatsApp tidak cocok dengan pemesanan ini.' }, { status: 403 });
    }
  } else if (Date.now() - booking.createdAt > FRESH_MS) {
    return NextResponse.json({ error: 'Masukkan juga nomor WhatsApp yang dipakai saat memesan.' }, { status: 403 });
  }

  const r = await linkBooking(code, user.id);
  if (r === 'taken') return NextResponse.json({ error: 'Tiket ini sudah tertaut ke akun lain.' }, { status: 409 });
  return NextResponse.json({ ok: true, code });
}
