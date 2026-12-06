import { NextResponse } from 'next/server';
import { SESSION_COOKIE, cookieOptions, signSession } from '@/lib/session';
import { DUMMY_HASH, checkPassword, findUserByEmail, toPublic } from '@/lib/users';
import { allow, clientIp } from '@/lib/ratelimit';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(b?.email ?? '').trim();
  const password = String(b?.password ?? '');

  if (!allow(`login:${clientIp(req)}:${email.toLowerCase()}`, 8)) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' }, { status: 429 });
  }
  const user = email ? await findUserByEmail(email) : null;
  const ok = await checkPassword(password, user?.passHash ?? DUMMY_HASH); // selalu dihitung agar waktu respons seragam
  if (!user || !ok) return NextResponse.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });

  const res = NextResponse.json({ ok: true, user: toPublic(user) });
  res.cookies.set(SESSION_COOKIE, await signSession(user.id), cookieOptions());
  return res;
}
