import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, safeNext, verifySession } from '@/lib/session';

// Pesan tiket (pilih kursi, bayar) wajib punya akun. Halaman film dan beranda tetap terbuka untuk siapa saja.
export async function proxy(req: NextRequest) {
  const uid = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const { pathname, search } = req.nextUrl;
  const isAuthPage = pathname === '/masuk' || pathname === '/daftar';

  if (isAuthPage) {
    if (!uid) return NextResponse.next();
    return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get('next')), req.url));
  }
  if (uid) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Silakan masuk dulu.' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/masuk';
  url.search = '';
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/show/:path*', '/checkout/:path*', '/akun/:path*', '/api/hold/:path*', '/api/book/:path*', '/api/account/:path*', '/masuk', '/daftar'],
};
