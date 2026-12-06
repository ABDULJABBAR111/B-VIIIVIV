import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import ComingPoster from '@/components/ComingPoster';
import RemindButton from '@/components/RemindButton';
import { getUpcoming, releaseLabel, untilLabel, bgSrc } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ComingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const film = getUpcoming(id);
  if (!film) notFound();
  const r = releaseLabel(film.releaseDate);

  return (
    <div className="film-page cs-detail" style={{ '--c1': film.tint, '--c2': film.tint2 } as CSSProperties}>
      <div className="film-bg cs-detail-bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {film.poster && <img src={bgSrc(film.poster)} alt="" />}
      </div>
      <div className="wrap film-hero">
        <div className="poster-col"><ComingPoster film={film} badge={false} /></div>
        <div>
          <Link href="/segera-tayang" className="crumb">Segera tayang</Link>
          <h1>{film.title}</h1>
          <div className="meta">
            <span className="badge">Segera</span>
            <span>{film.genre}</span>
            <span>{r.long}</span>
          </div>
          <p className="synopsis">{film.synopsis}</p>

          <div className="cs-count big"><b>{untilLabel(film.releaseDate)}</b><small>menuju tayang di bioskop</small></div>
          <RemindButton id={film.id} title={film.title} date={film.releaseDate} full />
          {film.note && <p className="cs-note">{film.note}</p>}
          <p className="cs-note">Jadwal jam tayang dan penjualan tiket dibuka mendekati tanggal rilis.</p>
        </div>
      </div>
    </div>
  );
}
