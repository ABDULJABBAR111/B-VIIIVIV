import { NextResponse } from 'next/server';
import { PAYMENT_METHODS } from '@/lib/data';
import { priceOf } from '@/lib/layout';
import { bookFromHold } from '@/lib/store';

export const dynamic = 'force-dynamic';

// POST /api/book  { holdId, name, phone, method }
// Pembayaran DISIMULASIKAN. Untuk produksi: buat transaksi di payment gateway (Midtrans/Xendit),
// lalu panggil logika di bawah ini dari webhook "pembayaran berhasil".
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const holdId = String(body?.holdId ?? '');
  const name = String(body?.name ?? '').trim();
  const phone = String(body?.phone ?? '').replace(/[\s-]/g, '');
  const method = String(body?.method ?? '');

  if (name.length < 2 || name.length > 60)
    return NextResponse.json({ error: 'Nama harus 2–60 karakter' }, { status: 400 });
  if (!/^\+?\d{8,15}$/.test(phone))
    return NextResponse.json({ error: 'Nomor WhatsApp tidak valid' }, { status: 400 });
  if (!PAYMENT_METHODS.includes(method))
    return NextResponse.json({ error: 'Metode pembayaran tidak valid' }, { status: 400 });

  const result = await bookFromHold(holdId, { name, phone, method }, priceOf);

  if (!result)
    return NextResponse.json({ error: 'Waktu pemesanan habis, kursi sudah dilepas' }, { status: 410 });
  return NextResponse.json({ code: result.code });
}