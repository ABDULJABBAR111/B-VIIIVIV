import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';
import { wallPosters } from '@/lib/data';
import { safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Masuk — VIIIVIV' };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const sp = await searchParams;
  return <AuthForm mode="login" next={safeNext(sp.next)} posters={wallPosters()} />;
}
