// Sesi login: token bertanda tangan (HMAC-SHA256) yang disimpan di cookie httpOnly.
// Memakai Web Crypto, jadi file ini bisa dipakai di middleware (Edge) maupun di route/halaman (Node).

export const SESSION_COOKIE = 'bt_session';
export const SESSION_DAYS = 30;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET belum diisi (minimal 16 karakter). Isi di Environment Variables.');
  }
  return 'dev-only-secret-change-me-please'; // hanya untuk pengembangan lokal
}

const enc = new TextEncoder();

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  let bin = '';
  for (const b of sig) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function signSession(userId: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const payload = `${userId}.${exp}`;
  return `${payload}.${await hmac(payload)}`;
}

/** Mengembalikan id user kalau token sah dan belum kedaluwarsa, selain itu null. */
export async function verifySession(token?: string | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return null;
  const good = await hmac(`${uid}.${exp}`);
  return same(good, sig) ? uid : null;
}

export const cookieOptions = (maxAge = SESSION_DAYS * 86400) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
});

/** Tujuan setelah login: hanya alamat di situs ini (cegah open redirect). */
export function safeNext(v?: string | string[] | null): string {
  const s = (Array.isArray(v) ? v[0] : v) ?? '';
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s.slice(0, 300) : '/';
}
