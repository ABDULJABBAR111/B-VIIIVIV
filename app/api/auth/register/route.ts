import { NextResponse } from 'next/server';
import { SESSION_COOKIE, cookieOptions, signSession } from '@/lib/session';
import { createUser, findUserByEmail, normPhone, toPublic } from '@/lib/users';
import { allow, clientIp } from '@/lib/ratelimit';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  if (!allow(`reg:${clientIp(req)}`, 10)) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' }, { status: 429 });
  }
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(b?.name ?? '').trim();
  const email = String(b?.email ?? '').trim();
  const phone = String(b?.phone ?? '').trim();
  const password = String(b?.password ?? '');

  if (name.length < 2 || name.length > 60) return NextResponse.json({ error: 'Nama minimal 2 karakter.' }, { status: 400 });
  if (!EMAIL.test(email) || email.length > 120) return NextResponse.json({ error: 'Format email belum benar.' }, { status: 400 });
  const digits = normPhone(phone);
  if (digits.length < 9 || digits.length > 15) return NextResponse.json({ error: 'Nomor WhatsApp belum benar.' }, { status: 400 });
  if (password.length < 8 || password.length > 72) return NextResponse.json({ error: 'Kata sandi minimal 8 karakter.' }, { status: 400 });

  if (await findUserByEmail(email)) {
    return NextResponse.json({ error: 'Email ini sudah terdaftar. Silakan masuk.' }, { status: 409 });
  }
  try {
    const user = await createUser({ name, email, phone, password });
    const res = NextResponse.json({ ok: true, user: toPublic(user) });
    res.cookies.set(SESSION_COOKIE, await signSession(user.id), cookieOptions());
    return res;
  } catch (e) {
    if ((e as Error).message === 'EMAIL_TAKEN') {
      return NextResponse.json({ error: 'Email ini sudah terdaftar. Silakan masuk.' }, { status: 409 });
    }
    throw e;
  }
}
