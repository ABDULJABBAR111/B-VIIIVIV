// Helper sisi server: ambil pengguna yang sedang masuk dari cookie.
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySession } from './session';
import { findUserById, toPublic, type PublicUser } from './users';

export async function getCurrentUser(): Promise<PublicUser | null> {
  const jar = await cookies();
  const uid = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  const u = await findUserById(uid);
  return u ? toPublic(u) : null;
}
